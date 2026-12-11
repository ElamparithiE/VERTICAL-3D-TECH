import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 4000),
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  shopifyMode: (process.env.SHOPIFY_MODE ?? 'mock') as 'mock' | 'live',
  shopifyStoreDomain: process.env.SHOPIFY_STORE_DOMAIN ?? 'example-store.myshopify.com',
  crmMode: (process.env.CRM_MODE ?? 'mock') as 'mock' | 'live',
};
