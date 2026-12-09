import { Request, Response } from 'express';
import { Client, last5 } from '../models/Client';
import { issueToken } from '../lib/token';
import { isLocked, recordFailure, clearFailures } from '../lib/rateLimit';

const publicClient = (c: any) => ({
  id: c.id,
  fullName: c.fullName,
  phone: c.phone,
  email: c.email,
  preferredService: c.preferredService,
  active: c.active,
});

/**
 * POST /api/auth/register  { fullName, phone, email, preferredService }
 *
 * This is "start a visit", not "open a permanent account". If this phone
 * already has a live (active) session we reuse it; otherwise we create a brand
 * new client — even if the same person has booked (and finished) before.
 */
export const register = async (req: Request, res: Response) => {
  try {
    const { fullName, phone, email, preferredService } = req.body;
    if (!fullName || !phone) {
      return res.status(400).json({ message: 'Name and phone are required' });
    }
    if (last5(phone).length < 5) {
      return res.status(400).json({ message: 'Phone number must have at least 5 digits' });
    }

    let client = await Client.findOne({ phone, active: true }).sort({ createdAt: -1 });

    // No two live accounts may share an email at the same time.
    const emailLower = String(email || '').trim().toLowerCase();
    if (emailLower) {
      const clash = await Client.findOne({
        active: true,
        email: emailLower,
        _id: { $ne: client?._id ?? null },
      });
      if (clash) {
        return res.status(409).json({
          message: 'That email is already in use for a live booking. Finish or sign into that visit first.',
        });
      }
    }

    if (client) {
      // Already in a live visit on this phone — keep the same session, refresh details.
      client.fullName = fullName;
      if (email !== undefined) client.email = email;
      if (preferredService) client.preferredService = preferredService;
      await client.save();
    } else {
      client = await Client.create({ fullName, phone, email, preferredService });
    }
    res.status(201).json({ token: issueToken(client.id), client: publicClient(client) });
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Registration failed' });
  }
};

/**
 * POST /api/auth/login  { identifier, pin }
 *   identifier = email OR phone number;  pin = last 5 digits of the phone.
 * Used to pick a live visit back up on another device. Only matches an active
 * client, so a finished visit can't be signed back into.
 */
export const login = async (req: Request, res: Response) => {
  const identifier = String(req.body.identifier ?? req.body.phone ?? '').trim();
  const pin = String(req.body.pin ?? '');
  const key = `login:${identifier.toLowerCase()}`;
  if (isLocked(key)) {
    return res.status(429).json({ message: 'Too many attempts. Try again in 15 minutes.' });
  }
  if (!identifier || !pin) {
    return res.status(400).json({ message: 'Email or phone and PIN are required' });
  }

  const idLower = identifier.toLowerCase();
  const idLast5 = last5(identifier);
  const candidates = await Client.find({ active: true }).sort({ createdAt: -1 });
  const client = candidates.find(
    (c) =>
      (!!c.email && c.email === idLower) ||
      c.phone === identifier ||
      (idLast5.length === 5 && last5(c.phone) === idLast5)
  );

  if (!client || last5(client.phone) !== pin) {
    recordFailure(key);
    return res.status(401).json({ message: 'Email/phone or PIN is incorrect' });
  }
  clearFailures(key);
  res.json({ token: issueToken(client.id), client: publicClient(client) });
};

// GET /api/auth/me   (requires an active client token)
export const me = async (req: Request & { clientId?: string }, res: Response) => {
  const client = await Client.findById(req.clientId);
  if (!client || !client.active) return res.status(404).json({ message: 'Client not found' });
  res.json(publicClient(client));
};
