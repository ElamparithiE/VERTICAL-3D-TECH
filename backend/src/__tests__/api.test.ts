import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

describe('Canopy Configurator Backend API', () => {
  it('returns product catalog and 10x10 product specs', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(1);
    expect(res.body.products[0].id).toBe('custom-canopy-tent');
  });

  it('calculates dynamic pricing across sizes, setup types, walls, branding, and quantity discounts', async () => {
    const base10 = await request(app)
      .post('/api/pricing/calculate')
      .send({
        productId: 'custom-canopy-tent',
        size: '10x10',
        setupType: 'canopy-frame',
        walls: { back: 'none', leftSide: 'none', rightSide: 'none', front: 'none', printType: 'single-sided' },
        quantity: 1,
        customization: {
          style: 'classic',
          hasText: false,
          hasLogo: false,
          customizedSurfaceCount: 0,
          customNotesPresent: false,
        },
      });
    expect(base10.status).toBe(200);
    expect(base10.body.unitPrice).toBe(849);
    expect(base10.body.total).toBe(849);

    const customized = await request(app)
      .post('/api/pricing/calculate')
      .send({
        productId: 'custom-canopy-tent',
        size: '10x10',
        setupType: 'canopy-frame',
        walls: { back: 'full', leftSide: 'half', rightSide: 'half', front: 'none', printType: 'single-sided' },
        quantity: 2,
        customization: {
          style: 'custom',
          hasText: true,
          hasLogo: true,
          customizedSurfaceCount: 4,
          customNotesPresent: true,
        },
      });
    expect(customized.status).toBe(200);
    expect(customized.body.optionsPrice).toBeGreaterThan(0);
    expect(customized.body.brandingPrice).toBeGreaterThan(0);
    expect(customized.body.discountPercent).toBe(5);
    expect(customized.body.total).toBeLessThan(customized.body.subtotal);
  });

  it('adds configured tent with line item properties to mock Shopify cart and checks out', async () => {
    const config = {
      id: 'CFG-TEST01',
      productId: 'custom-canopy-tent',
      productType: 'canopy',
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      size: '8x8',
      setupType: 'canopy-frame',
      walls: {
        back: 'full',
        sidesMode: 'uniform',
        leftSide: 'none',
        rightSide: 'none',
        front: 'none',
        printType: 'single-sided',
      },
      quantity: 1,
      colors: { primary: '#F1B241', secondary: '#FFFFFF' },
      branding: { style: 'classic', variant: 'A', text: 'ELAMPARITHI', logo: null, customNotes: '' },
      surfaces: {
        roof: [],
        front: [],
        back: [],
        left: [],
        right: [],
        backWall: [],
        leftWall: [],
        rightWall: [],
        frontWall: [],
      },
      pricing: {
        currency: 'USD',
        basePrice: 749,
        optionsPrice: 175,
        brandingPrice: 15,
        quantity: 1,
        unitPrice: 939,
        subtotal: 939,
        discount: 0,
        discountPercent: 0,
        total: 939,
        breakdown: [],
        calculatedAt: new Date().toISOString(),
      },
    };

    const addRes = await request(app).post('/api/shopify/cart/add').send({
      productId: 'custom-canopy-tent',
      variantId: 'gid://shopify/ProductVariant/401003',
      variantTitle: "8' × 8' Canopy + Frame",
      quantity: 1,
      unitPrice: 939,
      totalPrice: 939,
      currency: 'USD',
      configurationId: 'CFG-TEST01',
      configuration: config,
      designReference: 'REF-ELAMPARITHI-8X8',
    });
    expect(addRes.status).toBe(201);
    expect(addRes.body.mode).toBe('mock');
    expect(addRes.body.items.length).toBeGreaterThanOrEqual(1);
    expect(addRes.body.items[0].properties.some((p: { name: string }) => p.name === 'Custom Text')).toBe(true);

    const checkoutRes = await request(app)
      .post('/api/shopify/checkout')
      .send({ customerEmail: 'elamparithi@example.com' });
    expect(checkoutRes.status).toBe(201);
    expect(checkoutRes.body.mode).toBe('mock');
    expect(checkoutRes.body.orderNumber).toMatch(/^MOCK-/);
  });

  it('validates upload constraints and submits CRM quotes', async () => {
    const badUpload = await request(app).post('/api/uploads/validate').send({
      fileName: 'malware.exe',
      mimeType: 'application/octet-stream',
      sizeBytes: 1024,
    });
    expect(badUpload.status).toBe(400);
    expect(badUpload.body.valid).toBe(false);

    const goodQuote = await request(app).post('/api/quotes').send({
      configurationId: 'CFG-TEST01',
      customerName: 'ELAMPARITHI',
      email: 'elamparithi@example.com',
      phone: '555-0199',
      organization: 'ELAMPARITHI Studio',
      configuration: { size: '10x10', pricing: { total: 999 } },
    });
    expect(goodQuote.status).toBe(201);
    expect(goodQuote.body.mode).toBe('mock-crm');
    expect(goodQuote.body.quoteId).toMatch(/^QT-/);
  });
});
