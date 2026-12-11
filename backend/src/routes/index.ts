import { Router } from 'express';
import {
  configurationDataSchema,
  pricingRequestSchema,
  quoteSubmissionSchema,
  shopifyCartAddSchema,
  shopifyCheckoutSchema,
  uploadValidationSchema,
} from '@configurator/shared';
import { validateBody } from '../middleware/validate';
import { getProductById, listProducts } from '../controllers/productController';
import { calculatePricing, getBasePricing } from '../controllers/pricingController';
import {
  createConfiguration,
  getConfigurationById,
  listConfigurations,
  updateConfigurationById,
} from '../controllers/configController';
import {
  addShopifyCartItem,
  createShopifyCheckout,
  getShopifyCart,
  removeShopifyCartItem,
} from '../controllers/shopifyController';
import { submitQuote, validateUpload } from '../controllers/quoteController';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'canopy-configurator-api', timestamp: new Date().toISOString() });
});

apiRouter.get('/products', listProducts);
apiRouter.get('/products/:id', getProductById);

apiRouter.get('/pricing/base', getBasePricing);
apiRouter.post('/pricing/calculate', validateBody(pricingRequestSchema), calculatePricing);

apiRouter.get('/configurations', listConfigurations);
apiRouter.post('/configurations', validateBody(configurationDataSchema), createConfiguration);
apiRouter.get('/configurations/:id', getConfigurationById);
apiRouter.put('/configurations/:id', validateBody(configurationDataSchema), updateConfigurationById);

apiRouter.get('/shopify/cart', getShopifyCart);
apiRouter.post('/shopify/cart/add', validateBody(shopifyCartAddSchema), addShopifyCartItem);
apiRouter.delete('/shopify/cart/:itemId', removeShopifyCartItem);
apiRouter.post('/shopify/checkout', validateBody(shopifyCheckoutSchema), createShopifyCheckout);

apiRouter.post('/quotes', validateBody(quoteSubmissionSchema), submitQuote);
apiRouter.post('/uploads/validate', validateBody(uploadValidationSchema), validateUpload);
