// Dashboard aggregate service.
//   GET /v1/dashboard/summary        -> { totalSales, totalOrders, totalCustomers, totalProducts, lowStock }
//   GET /v1/dashboard/top-products    -> TopProduct[]
//   GET /v1/dashboard/recent-orders  -> Order[]
//   GET /v1/dashboard/low-stock      -> Inventory[]
//   GET /v1/dashboard/customer-growth -> { labels, customers, newCustomers }
//   GET /v1/dashboard/recent-activity -> Activity[]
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

export const getCustomerGrowth = () =>
  config.useMock
    ? Promise.resolve({ labels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], customers: [120,135,148,167,182,201,218,240,258,279,298,320], newCustomers: [18,22,20,25,22,28,24,30,26,30,28,32] })
    : apiRequest('/v1/dashboard/customer-growth');

export const getRecentActivity = () =>
  config.useMock
    ? Promise.resolve([
        { type: 'sale', message: 'New sale completed — Order #1234 — $450.00', time: '2 hours ago', user: 'Sarah Chen' },
        { type: 'order', message: 'Order #1230 shipped to customer', time: '3 hours ago', user: 'System' },
        { type: 'product', message: 'Product "Wireless Headphones" stock updated', time: '5 hours ago', user: 'Admin' },
      ])
    : apiRequest('/v1/dashboard/recent-activity');
