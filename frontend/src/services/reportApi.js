// Reports service. All endpoints require the `view_reports` permission on the
// backend. When config.useMock is false the calls go to the real Laravel
// /v1/reports endpoints via apiRequest; when true a self-contained in-file
// mock returns plausible, structured data so the UI is fully functional.
import { config } from '../config.js';
import { apiRequest } from './http.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];

function delay(value) {
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));
}

// --- Self-contained mock data ------------------------------------------------
function mockSalesSeries() {
  const data = [8200, 9400, 7600, 11200, 12800, 10500, 13400, 14100];
  const total = data.reduce((s, v) => s + v, 0);
  return {
    labels: MONTHS,
    data,
    total,
    comparison: { value: 8.4, unit: '%', trend: 'up' },
  };
}

function mockPurchasesSeries() {
  const data = [5200, 6100, 4800, 7300, 6900, 6200, 8100, 7700];
  const total = data.reduce((s, v) => s + v, 0);
  return {
    labels: MONTHS,
    data,
    total,
    comparison: { value: 3.1, unit: '%', trend: 'up' },
  };
}

function mockExpensesReport() {
  const byCategory = [
    { category: 'rent', amount: 7200 },
    { category: 'salary', amount: 27000 },
    { category: 'utilities', amount: 1680.4 },
    { category: 'marketing', amount: 1920 },
    { category: 'other', amount: 540 },
  ];
  const data = [1200, 1250, 1180, 1320, 1410, 1290, 1500, 1490];
  const total = byCategory.reduce((s, c) => s + c.amount, 0);
  return {
    labels: MONTHS,
    data,
    byCategory,
    total,
    comparison: { value: 2.2, unit: '%', trend: 'up' },
  };
}

function mockInventoryReport() {
  const byCategory = [
    { category: 'Beverages', value: 18400, items: 320 },
    { category: 'Snacks', value: 12600, items: 540 },
    { category: 'Household', value: 22300, items: 210 },
    { category: 'Personal Care', value: 9800, items: 165 },
  ];
  const totalValue = byCategory.reduce((s, c) => s + c.value, 0);
  const totalItems = byCategory.reduce((s, c) => s + c.items, 0);
  return {
    totalValue,
    totalItems,
    lowStock: 6,
    byCategory,
  };
}

function mockProfitLoss() {
  const revenue = 99100;
  const expenses = 40320.4;
  const profit = revenue - expenses;
  const margin = ((profit / revenue) * 100).toFixed(1);
  return {
    revenue,
    expenses,
    profit,
    margin,
    monthly: {
      labels: MONTHS,
      revenue: [8200, 9400, 7600, 11200, 12800, 10500, 13400, 14100],
      expenses: [5200, 6100, 4800, 7300, 6900, 6200, 8100, 7700],
    },
  };
}

function mockDashboard() {
  const sales = mockSalesSeries();
  const expenses = mockExpensesReport();
  return {
    totalSales: sales.total,
    totalExpenses: expenses.total,
    netProfit: sales.total - expenses.total,
    orders: 248,
    customers: 132,
    products: 86,
    lowStock: 6,
  };
}

// --- Public API --------------------------------------------------------------
export const getReportDashboard = () =>
  config.useMock ? delay(mockDashboard()) : apiRequest('/v1/reports/dashboard');

export const getSalesReport = (params) =>
  config.useMock ? delay(mockSalesSeries()) : apiRequest('/v1/reports/sales', { params });

export const getPurchasesReport = (params) =>
  config.useMock ? delay(mockPurchasesSeries()) : apiRequest('/v1/reports/purchases', { params });

export const getInventoryReport = (params) =>
  config.useMock ? delay(mockInventoryReport()) : apiRequest('/v1/reports/inventory', { params });

export const getExpensesReport = (params) =>
  config.useMock ? delay(mockExpensesReport()) : apiRequest('/v1/reports/expenses', { params });

export const getProfitLoss = (params) =>
  config.useMock ? delay(mockProfitLoss()) : apiRequest('/v1/reports/profit-loss', { params });
