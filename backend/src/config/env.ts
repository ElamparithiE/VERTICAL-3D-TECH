import dotenv from 'dotenv';

dotenv.config();

const defaultOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
if (process.env.VERCEL_URL) {
  defaultOrigins.push(`https://${process.env.VERCEL_URL}`);
}
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  defaultOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  corsOrigins: (process.env.CORS_ORIGINS ?? defaultOrigins.join(','))
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  shopifyMode: (process.env.SHOPIFY_MODE ?? 'mock') as 'mock' | 'live',
  shopifyStoreDomain: process.env.SHOPIFY_STORE_DOMAIN ?? 'example-store.myshopify.com',
  crmMode: (process.env.CRM_MODE ?? 'mock') as 'mock' | 'live',
};
