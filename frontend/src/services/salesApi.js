// Sales service. Mirrors the Laravel API contract:
//   GET    /v1/sales              -> list (supports ?search=&status=&payment_method=&date_from=&date_to=)
//   GET    /v1/sales/{invoice}    -> single (invoice = sale_number)
//   GET    /v1/sales/overview     -> { labels, data, stats }
//   POST   /v1/sales              -> create sale
//   PUT    /v1/sales/{invoice}    -> update sale
//   PATCH  /v1/sales/{invoice}/cancel -> cancel sale
//   DELETE /v1/sales/{invoice}    -> delete sale
import { config } from '../config.js';
import { apiRequest } from './http.js';
import * as mock from './mockBackend.js';

export const getSales = (params) =>
  config.useMock ? mock.getSales(params) : apiRequest('/v1/sales', { params });

export const getSale = (invoice) =>
  config.useMock ? mock.getSale(invoice) : apiRequest(`/v1/sales/${invoice}`);

export const getSalesOverview = (params) =>
  config.useMock ? mock.getSalesOverview(params) : apiRequest('/v1/sales/overview', { params });

export const createSale = (payload) =>
  config.useMock ? mock.createSale(payload) : apiRequest('/v1/sales', { method: 'POST', body: payload });

export const updateSale = (invoice, payload) =>
  config.useMock ? mock.updateSale(invoice, payload) : apiRequest(`/v1/sales/${invoice}`, { method: 'PUT', body: payload });

export const cancelSale = (invoice) =>
  config.useMock ? mock.cancelSale(invoice) : apiRequest(`/v1/sales/${invoice}/cancel`, { method: 'PATCH' });

export const deleteSale = (invoice) =>
  config.useMock ? mock.deleteSale(invoice) : apiRequest(`/v1/sales/${invoice}`, { method: 'DELETE' });
