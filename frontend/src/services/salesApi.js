// Sales service. Mirrors the Laravel API contract:
//   GET    /v1/sales              -> list (supports ?search=&status=)
//   GET    /v1/sales/{invoice}    -> single (invoice = sale_number)
//   GET    /v1/sales/overview     -> { labels, data }
import { config } from '../config.js';
import { apiRequest } from './http.js';
import * as mock from './mockBackend.js';

export const getSales = (params) =>
  config.useMock ? mock.getSales(params) : apiRequest('/v1/sales', { params });

export const getSale = (invoice) =>
  config.useMock ? mock.getSale(invoice) : apiRequest(`/v1/sales/${invoice}`);

export const getSalesOverview = (params) =>
  config.useMock ? mock.getSalesOverview(params) : apiRequest('/v1/sales/overview', { params });
