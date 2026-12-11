import { Request, Response } from 'express';
import { ConfigurationData } from '@configurator/shared';
import { HttpError } from '../middleware/errorHandler';
import { configService } from '../services/configService';

export async function createConfiguration(req: Request, res: Response): Promise<void> {
  const saved = await configService.save(req.body as ConfigurationData);
  res.status(201).json({ configuration: saved });
}

export async function listConfigurations(_req: Request, res: Response): Promise<void> {
  const configurations = await configService.listAll();
  res.json({ configurations });
}

export async function getConfigurationById(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const config = await configService.getById(id);
  if (!config) {
    throw new HttpError(404, `Configuration '${id}' not found`);
  }
  res.json({ configuration: config });
}

export async function updateConfigurationById(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const updated = await configService.update(id, req.body as ConfigurationData);
  if (!updated) {
    throw new HttpError(404, `Configuration '${id}' not found`);
  }
  res.json({ configuration: updated });
}
