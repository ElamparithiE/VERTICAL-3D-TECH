import { PRODUCT_CATALOG, ProductDefinition, getProductById } from '@configurator/shared';

export class ProductService {
  listProducts(): ProductDefinition[] {
    return PRODUCT_CATALOG;
  }

  getProduct(id: string): ProductDefinition | undefined {
    return getProductById(id);
  }
}

export const productService = new ProductService();
