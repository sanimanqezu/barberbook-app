import { Response } from 'express';
import { AuthedRequest } from '../middleware/auth';
import { Notification } from '../models/Notification';

// GET /api/notifications  -> the signed-in customer's notifications
export const listMine = async (req: AuthedRequest, res: Response) => {
  const items = await Notification.find({ audience: 'client', recipient: req.clientId })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json(items);
};

// POST /api/notifications/read   { id? }   (no id = mark all read)
export const markMineRead = async (req: AuthedRequest, res: Response) => {
  const filter: Record<string, unknown> = { audience: 'client', recipient: req.clientId };
  if (req.body?.id) filter._id = req.body.id;
  await Notification.updateMany(filter, { $set: { read: true } });
  res.json({ ok: true });
};
