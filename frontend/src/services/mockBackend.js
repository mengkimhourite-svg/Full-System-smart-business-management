// In-browser mock backend. Seeds an in-memory store from data/mock.js and
// exposes the same async interface the real Laravel API will provide. This is
// the single source of mock data; switching to the real API (Phase 16.9) only
// requires config.useMock = false — nothing else in the app changes.

import { config } from '../config.js';
import {
  dashboardSummary as seedSummary,
  salesOverview,
  recentOrders as seedRecentOrders,
  topProducts as seedTopProducts,
  lowStock as seedLowStock,
  sales as seedSales,
  products as seedProducts,
  inventory as seedInventory,
  customers as seedCustomers,
  orders as seedOrders,
} from '../data/mock.js';

const delay = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));

const clone = (value) => structuredClone(value);

// --- In-memory stores (mutable during the session) -------------------------
let sales = clone(seedSales);
let orders = clone(seedOrders);
let products = clone(seedProducts);
let inventory = clone(seedInventory);
let customers = clone(seedCustomers);

// --- Filtering helpers ------------------------------------------------------
function matchesAll(item, filters) {
  const { search, status, category, customer } = filters || {};
  if (search) {
    const haystack = [item.customer, item.name, item.sku, item.invoice, item.id, item.email]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(String(search).toLowerCase())) return false;
  }
  if (status && item.status !== status) return false;
  if (category && item.category !== category) return false;
  if (customer && item.customer !== customer) return false;
  return true;
}

// --- Sales ------------------------------------------------------------------
export async function getSales(params) {
  const filtered = sales.filter((s) => matchesAll(s, params));
  return delay(filtered);
}

export async function getSale(invoice) {
  return delay(sales.find((s) => s.invoice === invoice) || null);
}

export async function getSalesOverview() {
  return delay(salesOverview);
}

// --- Orders -----------------------------------------------------------------
export async function getOrders(params) {
  const filtered = orders.filter((o) => matchesAll(o, params));
  return delay(filtered);
}

export async function getOrder(id) {
  return delay(orders.find((o) => o.id === id) || null);
}

export async function createOrder(payload) {
  const newOrder = {
    id: `ORD-${10242 + orders.length}`,
    customer: payload.customer,
    date: new Date().toISOString().slice(0, 10),
    items: payload.items?.length || 0,
    total: payload.totals?.grand ?? 0,
    payment: payload.payment || 'Pending',
    status: payload.status || 'Pending',
  };
  orders = [newOrder, ...orders];
  return delay(newOrder);
}

export async function updateOrder(id, payload) {
  orders = orders.map((o) => (o.id === id ? { ...o, ...payload, id } : o));
  return delay(orders.find((o) => o.id === id));
}

export async function cancelOrder(id) {
  return updateOrder(id, { status: 'Cancelled' });
}

// --- Products ---------------------------------------------------------------
export async function getProducts(params) {
  const filtered = products.filter((p) => matchesAll(p, params));
  return delay(filtered);
}

export async function getProduct(sku) {
  return delay(products.find((p) => p.sku === sku) || null);
}

export async function createProduct(payload) {
  const newProduct = {
    name: payload.name,
    sku: payload.sku,
    category: payload.category,
    price: Number(payload.price) || 0,
    stock: Number(payload.stock) || 0,
    status: payload.status || 'In Stock',
  };
  products = [newProduct, ...products];
  return delay(newProduct);
}

export async function updateProduct(sku, payload) {
  products = products.map((p) => (p.sku === sku ? { ...p, ...payload, sku } : p));
  return delay(products.find((p) => p.sku === sku));
}

export async function deleteProduct(sku) {
  products = products.filter((p) => p.sku !== sku);
  return delay(true);
}

// --- Inventory --------------------------------------------------------------
export async function getInventory(params) {
  const filtered = inventory.filter((i) => matchesAll(i, params));
  return delay(filtered);
}

export async function getInventoryItem(sku) {
  return delay(inventory.find((i) => i.sku === sku) || null);
}

export async function adjustStock({ product: productName, type, quantity, reason, reference }) {
  const item = inventory.find((i) => i.product === productName);
  if (!item) throw new Error(`Product "${productName}" not found in inventory.`);
  const qty = Number(quantity) || 0;
  const delta = type === 'Stock Out' ? -qty : type === 'Stock In' ? qty : type === 'Adjustment' ? qty : 0;
  const current = Math.max(0, item.current + delta);
  const status = current === 0 ? 'Out of Stock' : current <= item.min ? 'Low Stock' : 'In Stock';
  inventory = inventory.map((i) =>
    i.product === productName
      ? { ...i, current, status, updated: new Date().toISOString().slice(0, 10) }
      : i
  );
  products = products.map((p) =>
    p.name === productName ? { ...p, stock: current, status } : p
  );
  return delay(inventory.find((i) => i.product === productName));
}

// --- Customers --------------------------------------------------------------
export async function getCustomers(params) {
  const filtered = customers.filter((c) => matchesAll(c, params));
  return delay(filtered);
}

export async function getCustomer(id) {
  return delay(customers.find((c) => c.email === id) || null);
}

export async function getCustomerOrders(email) {
  return delay(orders.filter((o) => o.customer === customers.find((c) => c.email === email)?.name));
}

export async function createCustomer(payload) {
  const newCustomer = {
    name: payload.name,
    email: payload.email,
    phone: payload.phone || '',
    orders: 0,
    spent: 0,
    last: '—',
    status: payload.status || 'Active',
  };
  customers = [newCustomer, ...customers];
  return delay(newCustomer);
}

export async function updateCustomer(id, payload) {
  customers = customers.map((c) => (c.email === id ? { ...c, ...payload, email: id } : c));
  return delay(customers.find((c) => c.email === id));
}

export async function deleteCustomer(id) {
  customers = customers.filter((c) => c.email !== id);
  return delay(true);
}

// --- Dashboard aggregates ---------------------------------------------------
export async function getDashboardSummary() {
  const summary = {
    totalSales: sales.reduce((sum, s) => sum + (Number(s.total) || 0), 0),
    totalOrders: orders.length,
    totalCustomers: customers.length,
    totalProducts: products.length,
    lowStock: inventory.filter((i) => i.status !== 'In Stock').length,
  };
  return delay(summary);
}

export async function getTopProducts() {
  return delay(seedTopProducts);
}

export async function getRecentOrders() {
  return delay(orders.slice(0, 5));
}

export async function getLowStockItems() {
  return delay(inventory.filter((i) => i.status !== 'In Stock'));
}

// --- AI decision support (mock heuristics) -----------------------------------
export async function getSalesForecast() {
  const labels = salesOverview.labels;
  const last = salesOverview.data[salesOverview.data.length - 1];
  const forecast = labels.map((_, i) => Math.round(last * (1 + (i + 1) * 0.06)));
  return delay({
    labels,
    actual: salesOverview.data,
    forecast,
    insight: 'Sales trend is projected to grow ~6% per month based on recent history.',
  });
}

// Mock of the /v1/ai/sales-prediction stats endpoint (mirrors AIService.salesPrediction).
export async function getSalesPrediction(params) {
  const days = Number(params?.days) || 30;
  const avgDaily = 1250.0;
  return delay({
    method:
      'Heuristic: average daily completed-sales revenue over the last 30 days, extrapolated linearly.',
    window_days: 30,
    average_daily_revenue: avgDaily,
    predicted_period_days: days,
    predicted_revenue: Math.round(avgDaily * days * 100) / 100,
    note: 'Estimate only; does not account for seasonality, promotions, or stock constraints.',
  });
}

export async function getInventoryForecast() {
  const items = inventory
    .filter((i) => i.status !== 'In Stock')
    .map((i) => ({
      sku: i.sku,
      product: i.product,
      current: i.current,
      min: i.min,
      recommendedReorder: Math.max(i.min * 2 - i.current, 0),
    }));
  return delay({ items, insight: 'Reorder the flagged items before they hit zero stock.' });
}

export async function getCustomerAnalysis() {
  const analyzed = customers.map((c) => ({
    ...c,
    segment: c.spent > 1500 ? 'VIP' : c.spent > 500 ? 'Loyal' : c.status === 'New' ? 'New' : 'Standard',
  }));
  return delay({ customers: analyzed, insight: 'VIP customers drive the majority of revenue.' });
}

export async function getRecommendations() {
  return delay([
    'Restock "Sugar 1kg" and "Tea 100ct" — both are at or near zero.',
    'Promote "Cooking Oil 5L" to customers who bought "Premium Rice 25kg".',
    'Re-engage inactive customers with a targeted discount campaign.',
  ]);
}

export async function chat(message, history = []) {
  const reply = `Thanks for your question about "${message}". Based on current data, consider reviewing low-stock items and top-performing products.`;
  return delay({ reply, history: [...history, { role: 'user', content: message }, { role: 'assistant', content: reply }] });
}
