import { Request, Response } from 'express';
import { Service } from '../models/Service';

// GET /api/services  (public — active only unless ?all=1)
export const getServices = async (req: Request, res: Response) => {
  const filter = req.query.all ? {} : { active: true };
  const services = await Service.find(filter).sort({ category: 1, price: 1 });
  res.json(services);
};

// POST /api/services  (manager)
export const createService = async (req: Request, res: Response) => {
  try {
    const service = await Service.create(req.body);
    res.status(201).json(service);
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Failed to create service' });
  }
};

// PUT /api/services/:id  (manager)
export const updateService = async (req: Request, res: Response) => {
  try {
    const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!service) return res.status(404).json({ message: 'Service not found' });
    res.json(service);
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Failed to update service' });
  }
};

// DELETE /api/services/:id  (manager)
export const deleteService = async (req: Request, res: Response) => {
  const service = await Service.findByIdAndDelete(req.params.id);
  if (!service) return res.status(404).json({ message: 'Service not found' });
  res.json({ message: 'Service deleted' });
};
