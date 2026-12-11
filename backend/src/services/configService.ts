import crypto from 'crypto';
import { ConfigurationData } from '@configurator/shared';
import { persistenceStore } from '../models/persistenceStore';

export class ConfigService {
  async save(config: ConfigurationData): Promise<ConfigurationData> {
    const now = new Date().toISOString();
    const record: ConfigurationData = {
      ...config,
      id: config.id || `CFG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      createdAt: config.createdAt || now,
      updatedAt: now,
    };
    return persistenceStore.saveConfiguration(record);
  }

  async getById(id: string): Promise<ConfigurationData | null> {
    return persistenceStore.getConfiguration(id);
  }

  async listAll(): Promise<ConfigurationData[]> {
    return persistenceStore.listConfigurations();
  }

  async update(id: string, config: ConfigurationData): Promise<ConfigurationData | null> {
    const updated: ConfigurationData = {
      ...config,
      id,
      updatedAt: new Date().toISOString(),
    };
    return persistenceStore.updateConfiguration(id, updated);
  }
}

export const configService = new ConfigService();
