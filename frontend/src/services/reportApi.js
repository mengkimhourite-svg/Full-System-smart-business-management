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

function mockReportsCenter() {
  const kpis = {
    totalRevenue: { value: 156780, change: 12.5, trend: 'up', period: 'This Month' },
    totalSales: { value: 48250, change: 8.3, trend: 'up', period: 'This Month' },
    totalPurchases: { value: 42300, change: 5.2, trend: 'up', period: 'This Month' },
    totalExpenses: { value: 18450, change: -3.1, trend: 'down', period: 'This Month' },
    netProfit: { value: 96030, change: 15.8, trend: 'up', period: 'This Month' },
  };

  const reports = [
    { id: 1, name: 'Monthly Sales Summary', category: 'Sales', generatedBy: 'Admin User', dateRange: 'Aug 1-31, 2026', generatedDate: '2026-08-26T10:30:00Z', status: 'Completed', type: 'sales' },
    { id: 2, name: 'Purchase Order Report', category: 'Purchases', generatedBy: 'Manager', dateRange: 'Aug 1-31, 2026', generatedDate: '2026-08-25T14:15:00Z', status: 'Completed', type: 'purchases' },
    { id: 3, name: 'Inventory Valuation', category: 'Inventory', generatedBy: 'Admin User', dateRange: 'Aug 26, 2026', generatedDate: '2026-08-26T09:00:00Z', status: 'Completed', type: 'inventory' },
    { id: 4, name: 'Product Performance Analysis', category: 'Products', generatedBy: 'AI System', dateRange: 'Jul 1 - Aug 26, 2026', generatedDate: '2026-08-26T08:00:00Z', status: 'Completed', type: 'products' },
    { id: 5, name: 'Customer Revenue Report', category: 'Customers', generatedBy: 'Admin User', dateRange: 'Aug 1-31, 2026', generatedDate: '2026-08-24T11:45:00Z', status: 'Completed', type: 'customers' },
    { id: 6, name: 'Supplier Performance', category: 'Suppliers', generatedBy: 'Manager', dateRange: 'Q3 2026', generatedDate: '2026-08-20T16:30:00Z', status: 'Completed', type: 'suppliers' },
    { id: 7, name: 'Expense Breakdown', category: 'Expenses', generatedBy: 'Admin User', dateRange: 'Aug 1-31, 2026', generatedDate: '2026-08-26T11:00:00Z', status: 'Completed', type: 'expenses' },
    { id: 8, name: 'Profit & Loss Statement', category: 'Finance', generatedBy: 'Admin User', dateRange: 'Aug 2026', generatedDate: '2026-08-26T12:00:00Z', status: 'Completed', type: 'profit-loss' },
    { id: 9, name: 'AI Business KPI Report', category: 'AI Insights', generatedBy: 'AI System', dateRange: 'Aug 1-26, 2026', generatedDate: '2026-08-26T07:00:00Z', status: 'Completed', type: 'ai-kpi' },
    { id: 10, name: 'Weekly Sales Forecast', category: 'AI Insights', generatedBy: 'AI System', dateRange: 'Aug 27 - Sep 2, 2026', generatedDate: '2026-08-26T06:00:00Z', status: 'Processing', type: 'ai-kpi' },
    { id: 11, name: 'Low Stock Alert Report', category: 'Inventory', generatedBy: 'System', dateRange: 'Aug 26, 2026', generatedDate: '2026-08-26T05:00:00Z', status: 'Completed', type: 'inventory' },
    { id: 12, name: 'Customer Retention Analysis', category: 'Customers', generatedBy: 'AI System', dateRange: 'Q3 2026', generatedDate: '2026-08-25T10:00:00Z', status: 'Completed', type: 'customers' },
  ];

  const charts = {
    revenueTrend: {
      labels: MONTHS,
      actual: [142300, 139450, 156780, 148900, 162340, 171200, 168900, 184500],
      forecast: [145000, 142000, 158000, 152000, 165000, 174000, 172000, 188000],
    },
    salesPerformance: {
      labels: MONTHS,
      revenue: [8200, 9400, 7600, 11200, 12800, 10500, 13400, 14100],
      orders: [120, 145, 110, 165, 185, 155, 195, 210],
    },
    expenseAnalysis: {
      labels: ['Rent', 'Salary', 'Utilities', 'Marketing', 'Other'],
      values: [7200, 27000, 1680, 1920, 540],
    },
    profitOverview: {
      labels: MONTHS,
      revenue: [8200, 9400, 7600, 11200, 12800, 10500, 13400, 14100],
      expenses: [5200, 6100, 4800, 7300, 6900, 6200, 8100, 7700],
      profit: [3000, 3300, 2800, 3900, 5900, 4300, 5300, 6400],
    },
    productPerformance: [
      { name: 'Premium Rice 25kg', revenue: 48500, units: 1617, margin: 28 },
      { name: 'Cooking Oil 5L', revenue: 38200, units: 1273, margin: 25 },
      { name: 'Instant Noodles 30pk', revenue: 22100, units: 884, margin: 32 },
      { name: 'Fish Sauce 700ml', revenue: 18900, units: 1260, margin: 35 },
      { name: 'Sugar 1kg', revenue: 12400, units: 4133, margin: 18 },
    ],
  };

  const summary = {
    total: reports.length,
    sales: reports.filter((r) => r.category === 'Sales').length,
    purchases: reports.filter((r) => r.category === 'Purchases').length,
    inventory: reports.filter((r) => r.category === 'Inventory').length,
    finance: reports.filter((r) => r.category === 'Finance').length,
    aiInsights: reports.filter((r) => r.category === 'AI Insights').length,
  };

  return delay({ kpis, reports, charts, summary });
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

export const getReportsCenter = (params) =>
  config.useMock ? delay(mockReportsCenter()) : apiRequest('/v1/reports/center', { params });
