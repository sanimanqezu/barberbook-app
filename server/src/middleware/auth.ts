import { Request, Response, NextFunction } from 'express';
import { verifyToken, verifyStaffToken } from '../lib/token';
import { Client } from '../models/Client';
import { Barber } from '../models/Barber';

export interface AuthedRequest extends Request {
  clientId?: string;
  barberId?: string;
}

const bearer = (req: Request): string => {
  const h = req.header('Authorization') || '';
  return h.startsWith('Bearer ') ? h.slice(7) : '';
};

/**
 * Customer auth — a valid bearer token AND an still-active client. Once the
 * visit is done the client is deactivated, so the token stops working and the
 * customer is effectively signed out everywhere.
 */
export const requireClient = async (req: AuthedRequest, res: Response, next: NextFunction) => {
  const clientId = verifyToken(bearer(req));
  if (!clientId) return res.status(401).json({ message: 'Please sign in to continue' });
  const client = await Client.findById(clientId).select('active');
  if (!client || !client.active) {
    return res.status(401).json({ message: 'This session has ended — please book again' });
  }
  req.clientId = clientId;
  next();
};

/** Manager/admin auth — a shared admin password in the X-Manager-Key header. */
export const requireManager = (req: Request, res: Response, next: NextFunction) => {
  const expected = process.env.MANAGER_KEY || 'barber-admin';
  if (req.header('X-Manager-Key') !== expected) {
    return res.status(401).json({ message: 'Manager access required' });
  }
  next();
};

/**
 * Barber auth — a staff token in the X-Staff-Token header, tied to an active
 * barber. Sets req.barberId so every barber route is scoped to that barber.
 */
export const requireBarber = async (req: AuthedRequest, res: Response, next: NextFunction) => {
  const token = req.header('X-Staff-Token') || '';
  const barberId = verifyStaffToken(token);
  if (!barberId) return res.status(401).json({ message: 'Please sign in as a barber' });
  const barber = await Barber.findById(barberId).select('active');
  if (!barber || !barber.active) {
    return res.status(401).json({ message: 'This barber account is no longer active' });
  }
  req.barberId = barberId;
  next();
};
