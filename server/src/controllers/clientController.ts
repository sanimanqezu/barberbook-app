import { Request, Response } from 'express';
import { QueryFilter } from 'mongoose';
import { Client, IClient } from '../models/Client';
import { Appointment } from '../models/Appointment';

/** Only these fields may be set from a request body — never spread req.body raw. */
const CLIENT_FIELDS = ['fullName', 'phone', 'email', 'preferredService', 'notes', 'active'] as const;
const pickClientFields = (body: any): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const key of CLIENT_FIELDS) {
    if (body?.[key] !== undefined) out[key] = body[key];
  }
  return out;
};

// GET /api/clients  (optional ?search=)
export const getClients = async (req: Request, res: Response) => {
  try {
    const { search } = req.query;
    const filter: QueryFilter<IClient> = search
      ? { fullName: { $regex: String(search), $options: 'i' } }
      : {};
    const clients = await Client.find(filter).sort({ createdAt: -1 });
    res.json(clients);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch clients', error: String(err) });
  }
};

// GET /api/clients/:id
export const getClient = async (req: Request, res: Response) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json(client);
  } catch (err) {
    res.status(400).json({ message: 'Invalid client id', error: String(err) });
  }
};

// POST /api/clients
export const createClient = async (req: Request, res: Response) => {
  try {
    const client = await Client.create(pickClientFields(req.body));
    res.status(201).json(client);
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Failed to create client' });
  }
};

// PUT /api/clients/:id
export const updateClient = async (req: Request, res: Response) => {
  try {
    const client = await Client.findByIdAndUpdate(req.params.id, pickClientFields(req.body), {
      new: true,
      runValidators: true,
    });
    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json(client);
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Failed to update client' });
  }
};

// DELETE /api/clients/:id  (also removes their appointments)
export const deleteClient = async (req: Request, res: Response) => {
  try {
    const client = await Client.findByIdAndDelete(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    await Appointment.deleteMany({ client: req.params.id });
    res.json({ message: 'Client and related appointments deleted' });
  } catch (err) {
    res.status(400).json({ message: 'Failed to delete client', error: String(err) });
  }
};
