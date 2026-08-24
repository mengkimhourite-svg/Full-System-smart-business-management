// Products service.
//   GET    /v1/products            -> list (supports ?search=&category=&status=)
//   GET    /v1/products/{sku}     -> single
//   POST   /v1/products           -> create
//   PUT    /v1/products/{sku}     -> update
//   DELETE /v1/products/{sku}     -> delete
import { config } from '../config.js';
import { apiRequest } from './http.js';
import * as mock from './mockBackend.js';

export const getProducts = (params) =>
  config.useMock ? mock.getProducts(params) : apiRequest('/v1/products', { params });

export const getProduct = (sku) =>
  config.useMock ? mock.getProduct(sku) : apiRequest(`/v1/products/${sku}`);

export const createProduct = (payload) =>
  config.useMock ? mock.createProduct(payload) : apiRequest('/v1/products', { method: 'POST', body: payload });

export const updateProduct = (sku, payload) =>
  config.useMock
    ? mock.updateProduct(sku, payload)
    : apiRequest(`/v1/products/${sku}`, { method: 'PUT', body: payload });

export const deleteProduct = (sku) =>
  config.useMock ? mock.deleteProduct(sku) : apiRequest(`/v1/products/${sku}`, { method: 'DELETE' });
