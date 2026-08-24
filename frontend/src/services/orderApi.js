// Orders service.
//   GET    /v1/orders                 -> list (supports ?search=&status=)
//   GET    /v1/orders/{id}            -> single
//   POST   /v1/orders                 -> create
//   PUT    /v1/orders/{id}            -> update
//   POST   /v1/orders/{id}/cancel     -> cancel
import { config } from '../config.js';
import { apiRequest } from './http.js';
import * as mock from './mockBackend.js';

export const getOrders = (params) =>
  config.useMock ? mock.getOrders(params) : apiRequest('/v1/orders', { params });

export const getOrder = (id) =>
  config.useMock ? mock.getOrder(id) : apiRequest(`/v1/orders/${id}`);

export const createOrder = (payload) =>
  config.useMock ? mock.createOrder(payload) : apiRequest('/v1/orders', { method: 'POST', body: payload });

export const updateOrder = (id, payload) =>
  config.useMock
    ? mock.updateOrder(id, payload)
    : apiRequest(`/v1/orders/${id}`, { method: 'PUT', body: payload });

export const cancelOrder = (id) =>
  config.useMock
    ? mock.cancelOrder(id)
    : apiRequest(`/v1/orders/${id}/cancel`, { method: 'POST' });
