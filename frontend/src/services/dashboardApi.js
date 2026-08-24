// Dashboard aggregate service.
//   GET /v1/dashboard/summary        -> { totalSales, totalOrders, totalCustomers, totalProducts, lowStock }
//   GET /v1/dashboard/top-products    -> TopProduct[]
//   GET /v1/dashboard/recent-orders  -> Order[]
//   GET /v1/dashboard/low-stock      -> Inventory[]
import { config } from '../config.js';
import { apiRequest } from './http.js';
import * as mock from './mockBackend.js';

export const getDashboardSummary = () =>
  config.useMock ? mock.getDashboardSummary() : apiRequest('/v1/dashboard/summary');

export const getTopProducts = () =>
  config.useMock ? mock.getTopProducts() : apiRequest('/v1/dashboard/top-products');

export const getRecentOrders = () =>
  config.useMock ? mock.getRecentOrders() : apiRequest('/v1/dashboard/recent-orders');

export const getLowStockItems = () =>
  config.useMock ? mock.getLowStockItems() : apiRequest('/v1/dashboard/low-stock');
