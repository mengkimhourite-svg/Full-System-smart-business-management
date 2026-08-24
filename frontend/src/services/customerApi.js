// Customers service. Customers are keyed by email (used as the route id).
//   GET    /v1/customers                    -> list (supports ?search=&status=)
//   GET    /v1/customers/{id}               -> single (id = email)
//   GET    /v1/customers/{id}/orders       -> related orders
//   POST   /v1/customers                   -> create
//   PUT    /v1/customers/{id}              -> update
//   DELETE /v1/customers/{id}              -> delete
import { config } from '../config.js';
import { apiRequest } from './http.js';
import * as mock from './mockBackend.js';

export const getCustomers = (params) =>
  config.useMock ? mock.getCustomers(params) : apiRequest('/v1/customers', { params });

export const getCustomer = (id) =>
  config.useMock ? mock.getCustomer(id) : apiRequest(`/v1/customers/${encodeURIComponent(id)}`);

export const getCustomerOrders = (id) =>
  config.useMock ? mock.getCustomerOrders(id) : apiRequest(`/v1/customers/${encodeURIComponent(id)}/orders`);

export const createCustomer = (payload) =>
  config.useMock ? mock.createCustomer(payload) : apiRequest('/v1/customers', { method: 'POST', body: payload });

export const updateCustomer = (id, payload) =>
  config.useMock
    ? mock.updateCustomer(id, payload)
    : apiRequest(`/v1/customers/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });

export const deleteCustomer = (id) =>
  config.useMock ? mock.deleteCustomer(id) : apiRequest(`/v1/customers/${encodeURIComponent(id)}`, { method: 'DELETE' });
