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

const createFormData = (payload) => {
  const formData = new FormData();
  Object.keys(payload).forEach((key) => {
    if (key === 'imageFile' && payload[key] instanceof File) {
      formData.append('image_url', payload[key]);
    } else if (payload[key] !== undefined && payload[key] !== null) {
      formData.append(key, payload[key]);
    }
  });
  return formData;
};

export const createProduct = (payload) => {
  if (config.useMock) {
    return mock.createProduct(payload);
  }

  if (payload.imageFile) {
    const formData = createFormData(payload);
    return apiRequest('/v1/products', {
      method: 'POST',
      body: formData,
      headers: {},
    });
  }

  return apiRequest('/v1/products', { method: 'POST', body: payload });
};

export const updateProduct = (sku, payload) => {
  if (config.useMock) {
    return mock.updateProduct(sku, payload);
  }

  if (payload.imageFile) {
    const formData = createFormData(payload);
    return apiRequest(`/v1/products/${sku}`, {
      method: 'PUT',
      body: formData,
      headers: {},
    });
  }

  return apiRequest(`/v1/products/${sku}`, { method: 'PUT', body: payload });
};

export const deleteProduct = (sku) =>
  config.useMock ? mock.deleteProduct(sku) : apiRequest(`/v1/products/${sku}`, { method: 'DELETE' });

export const uploadProductImage = async (sku, file) => {
  if (config.useMock) {
    return { image_url: URL.createObjectURL(file) };
  }

  const formData = new FormData();
  formData.append('image_url', file);

  return apiRequest(`/v1/products/${sku}/image`, {
    method: 'POST',
    body: formData,
    headers: {},
  });
};
