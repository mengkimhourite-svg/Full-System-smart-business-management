// Inventory service.
//   GET    /v1/inventory                -> list (supports ?search=&category=&status=)
//   GET    /v1/inventory/sku/{sku}      -> single
//   POST   /v1/inventory/adjust-by-name -> stock adjustment
import { config } from '../config.js';
import { apiRequest } from './http.js';
import * as mock from './mockBackend.js';

export const getInventory = (params) =>
  config.useMock ? mock.getInventory(params) : apiRequest('/v1/inventory', { params });

export const getInventoryItem = (sku) =>
  config.useMock ? mock.getInventoryItem(sku) : apiRequest(`/v1/inventory/sku/${sku}`);

export const adjustStock = (payload) =>
  config.useMock
    ? mock.adjustStock(payload)
    : apiRequest('/v1/inventory/adjust-by-name', { method: 'POST', body: payload });
