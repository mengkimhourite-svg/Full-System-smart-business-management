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
  const enriched = sales.map((s, idx) => ({
    ...s,
    id: s.id || idx + 1,
    customer_id: s.customer_id || idx + 1,
    customer_email: s.customer_email || `${s.customer?.toLowerCase().replace(/\s/g, '.')}@example.com`,
    user_name: s.user_name || 'Admin User',
    payment_method: s.payment_method || 'Cash',
    datetime: s.datetime || `${s.date}T${String(8 + (idx % 12)).padStart(2, '0')}:${String(idx * 7 % 60).padStart(2, '0')}:00`,
    created_at: s.created_at || `${s.date}T${String(8 + (idx % 12)).padStart(2, '0')}:${String(idx * 7 % 60).padStart(2, '0')}:00`,
    items_count: s.items_count || s.items || 0,
    lineItems: s.lineItems || [],
  }));

  let filtered = enriched.filter((s) => {
    const matchesSearch =
      !params?.search ||
      s.customer?.toLowerCase().includes(params.search.toLowerCase()) ||
      s.invoice?.toLowerCase().includes(params.search.toLowerCase()) ||
      s.id?.toString().includes(params.search);
    const matchesStatus = !params?.status || s.status === params.status;
    const matchesCustomer = !params?.customer || s.customer === params.customer;
    const matchesPaymentMethod = !params?.payment_method || s.payment_method === params.payment_method;
    const matchesDate = !params?.dateRange || matchesDateRange(s.date || s.datetime, params.dateRange);
    return matchesSearch && matchesStatus && matchesCustomer && matchesPaymentMethod && matchesDate;
  });

  return delay(filtered);
}

export async function getSale(invoice) {
  const sale = sales.find((s) => s.invoice === invoice) || null;
  if (sale) {
    return delay({
      ...sale,
      id: sale.id || 1,
      customer_id: sale.customer_id || 1,
      customer_email: sale.customer_email || `${sale.customer?.toLowerCase().replace(/\s/g, '.')}@example.com`,
      user_name: sale.user_name || 'Admin User',
      payment_method: sale.payment_method || 'Cash',
      datetime: sale.datetime || `${sale.date}T08:00:00`,
      created_at: sale.created_at || `${sale.date}T08:00:00`,
      items_count: sale.items_count || sale.items || 0,
      lineItems: sale.lineItems || [],
    });
  }
  return delay(null);
}

export async function getSalesOverview() {
  const totalSales = sales.filter(s => s.status === 'Completed').reduce((sum, s) => sum + s.total, 0);
  const today = new Date().toISOString().slice(0, 10);
  const todayRevenue = sales.filter(s => s.status === 'Completed' && s.date === today).reduce((sum, s) => sum + s.total, 0);
  const totalOrders = sales.length;
  const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

  return delay({
    ...salesOverview,
    stats: {
      total_sales: totalSales,
      today_revenue: todayRevenue,
      total_orders: totalOrders,
      avg_order_value: avgOrderValue,
    },
  });
}

export async function createSale(payload) {
  const idx = sales.length;
  const newSale = {
    id: idx + 1,
    invoice: `INV-${2041 + idx}`,
    customer: payload.customer || 'Walk-in',
    customer_id: payload.customer_id || null,
    customer_email: payload.customer_email || '',
    user_name: 'Admin User',
    date: new Date().toISOString().slice(0, 10),
    datetime: new Date().toISOString(),
    created_at: new Date().toISOString(),
    items: payload.items?.length || 0,
    items_count: payload.items?.length || 0,
    total: payload.items?.reduce((sum, i) => sum + (i.quantity * i.unit_price), 0) || 0,
    subtotal: payload.items?.reduce((sum, i) => sum + (i.quantity * i.unit_price), 0) || 0,
    discount: payload.discount || 0,
    tax: payload.tax || 0,
    payment: payload.payment_status || 'Paid',
    payment_method: payload.payment_method || 'Cash',
    status: payload.status || 'Completed',
    lineItems: payload.items || [],
  };
  sales = [newSale, ...sales];
  return delay(newSale);
}

export async function updateSale(invoice, payload) {
  sales = sales.map((s) => (s.invoice === invoice ? { ...s, ...payload, invoice } : s));
  return delay(sales.find((s) => s.invoice === invoice));
}

export async function cancelSale(invoice) {
  sales = sales.map((s) => (s.invoice === invoice ? { ...s, status: 'Cancelled', payment: 'Refunded' } : s));
  return delay(sales.find((s) => s.invoice === invoice));
}

export async function deleteSale(invoice) {
  sales = sales.filter((s) => s.invoice !== invoice);
  return delay(true);
}

// --- Orders -----------------------------------------------------------------
export async function getOrders(params) {
  const enriched = orders.map((o, idx) => ({
    ...o,
    order_number: o.order_number || `ORD-${String(10241 - idx).padStart(5, '0')}`,
    customer_id: o.customer_id || `CUS${String(idx + 1).padStart(3, '0')}`,
    total_items: o.total_items || o.items || 0,
    total_amount: o.total_amount || o.total || 0,
    payment_method: o.payment_method || o.payment || 'Cash',
    order_date: o.order_date || `${o.date}T${String(8 + (idx % 12)).padStart(2, '0')}:${String(idx * 7 % 60).padStart(2, '0')}:00`,
    created_by: o.created_by || 'Admin User',
  }));
  
  let filtered = enriched.filter((o) => {
    const matchesSearch =
      !params?.search ||
      o.order_number?.toLowerCase().includes(params.search.toLowerCase()) ||
      o.customer?.toLowerCase().includes(params.search.toLowerCase()) ||
      o.id?.toLowerCase().includes(params.search.toLowerCase());
    const matchesStatus = !params?.status || o.status === params.status;
    const matchesCustomer = !params?.customer || o.customer === params.customer;
    const matchesDate = !params?.dateRange || matchesDateRange(o.order_date || o.date, params.dateRange);
    return matchesSearch && matchesStatus && matchesCustomer && matchesDate;
  });
  
  return delay(filtered);
}

function matchesDateRange(dateStr, range) {
  const date = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  switch (range) {
    case 'today':
      return date >= today;
    case 'yesterday': {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return date >= yesterday && date < today;
    }
    case 'thisWeek': {
      const weekStart = new Date(today);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      return date >= weekStart;
    }
    case 'thisMonth':
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    case 'lastMonth': {
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return date.getMonth() === lastMonth.getMonth() && date.getFullYear() === lastMonth.getFullYear();
    }
    default:
      return true;
  }
}

export async function getOrder(id) {
  return delay(orders.find((o) => o.id === id) || null);
}

export async function createOrder(payload) {
  const newOrder = {
    id: `ORD-${10242 + orders.length}`,
    order_number: `ORD-${String(10242 + orders.length).padStart(5, '0')}`,
    customer: payload.customer,
    customer_id: payload.customer_id || `CUS${String(orders.length + 1).padStart(3, '0')}`,
    date: new Date().toISOString().slice(0, 10),
    order_date: new Date().toISOString(),
    items: payload.items?.length || 0,
    total_items: payload.total_items || payload.items?.length || 0,
    total: payload.totals?.grand ?? 0,
    total_amount: payload.totals?.grand ?? 0,
    payment: payload.payment || 'Pending',
    payment_method: payload.payment_method || 'Cash',
    status: payload.status || 'Pending',
    created_by: payload.created_by || 'Admin User',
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
  const { imageFile, ...rest } = payload;
  const newProduct = {
    name: rest.name,
    sku: rest.sku,
    category: rest.category,
    description: rest.description || '',
    price: Number(rest.price) || 0,
    cost: Number(rest.cost) || 0,
    stock: Number(rest.stock) || 0,
    min: Number(rest.min) || 0,
    status: rest.status || 'In Stock',
    image_url: (imageFile && imageFile instanceof File) ? URL.createObjectURL(imageFile) : (rest.image_url || ''),
  };
  products = [newProduct, ...products];
  return delay(newProduct);
}

export async function updateProduct(sku, payload) {
  const { imageFile, ...rest } = payload;
  const updateData = { ...rest };
  if (imageFile && imageFile instanceof File) {
    updateData.image_url = URL.createObjectURL(imageFile);
  }
  products = products.map((p) => (p.sku === sku ? { ...p, ...updateData, sku } : p));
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

export async function adjustStock({ id, product: productName, type, quantity, reason, reference }) {
  const item = inventory.find((i) => (id ? i.id === id : i.product === productName));
  if (!item) throw new Error(`Product "${productName || id}" not found in inventory.`);
  const qty = Number(quantity) || 0;
  const delta = type === 'Stock Out' ? -qty : type === 'Stock In' ? qty : type === 'Adjustment' ? qty : 0;
  const current = Math.max(0, item.current + delta);
  const status = current === 0 ? 'Out of Stock' : current <= item.min ? 'Low Stock' : 'In Stock';
  inventory = inventory.map((i) =>
    (id ? i.id === id : i.product === productName)
      ? { ...i, current, status, updated: new Date().toISOString().slice(0, 10) }
      : i
  );
  products = products.map((p) =>
    p.name === item.product ? { ...p, stock: current, status } : p
  );
  return delay(inventory.find((i) => (id ? i.id === id : i.product === productName)));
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
  const analyzed = customers.map((c, idx) => ({
    ...c,
    id: c.id || idx + 1,
    segment: c.spent > 1500 ? 'VIP' : c.spent > 500 ? 'Loyal' : c.status === 'New' ? 'New' : 'Regular',
    ai_score: Math.min(100, Math.round((c.orders * 2) + (c.spent / 50) + Math.random() * 10)),
    churn_risk: c.status === 'Inactive' ? 'High' : c.orders < 5 ? 'Medium' : 'Low',
    clv: Math.round(c.spent * 2.5 + Math.random() * 500),
    purchase_frequency: c.orders > 20 ? 'Weekly' : c.orders > 10 ? 'Bi-Weekly' : c.orders > 5 ? 'Monthly' : 'Occasional',
  }));

  const totalCustomers = analyzed.length;
  const activeCustomers = analyzed.filter((c) => c.status === 'Active').length;
  const newCustomers = analyzed.filter((c) => c.status === 'New').length;
  const returningCustomers = analyzed.filter((c) => c.orders > 5).length;

  const totalRevenue = analyzed.reduce((sum, c) => sum + c.spent, 0);
  const avgCLV = Math.round(analyzed.reduce((sum, c) => sum + c.clv, 0) / totalCustomers);
  const avgScore = Math.round(analyzed.reduce((sum, c) => sum + c.ai_score, 0) / totalCustomers);

  const segmentDistribution = {
    VIP: analyzed.filter((c) => c.segment === 'VIP').length,
    Loyal: analyzed.filter((c) => c.segment === 'Loyal').length,
    Regular: analyzed.filter((c) => c.segment === 'Regular').length,
    New: analyzed.filter((c) => c.segment === 'New').length,
    AtRisk: analyzed.filter((c) => c.churn_risk === 'High').length,
  };

  const customerGrowth = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    data: [45, 52, 48, 61, 55, 67, 72, 85],
  };

  const revenueByCustomer = analyzed
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 5)
    .map((c) => ({ name: c.name, revenue: c.spent }));

  const retentionRate = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    data: [78, 82, 85, 83, 87, 89, 91, 92],
  };

  return delay({
    customers: analyzed,
    summary: {
      totalCustomers,
      activeCustomers,
      newCustomers,
      returningCustomers,
      totalRevenue,
      avgCLV,
      avgScore,
    },
    segmentDistribution,
    customerGrowth,
    revenueByCustomer,
    retentionRate,
    insight: 'VIP customers drive 68% of total revenue. Focus on retention strategies for at-risk segments.',
    recommendations: [
      'Launch a VIP loyalty program to retain top 20% of customers',
      'Send personalized re-engagement emails to at-risk customers',
      'Offer bundle discounts to increase purchase frequency',
    ],
  });
}

export async function getAIInsights() {
  const kpis = {
    totalRevenue: { value: 156780, change: 12.5, trend: 'up', target: 180000, period: 'This Month' },
    totalSales: { value: 4825, change: 8.3, trend: 'up', target: 5500, period: 'This Month' },
    netProfit: { value: 42890, change: 15.2, trend: 'up', target: 50000, period: 'This Month' },
    businessHealth: { value: 87, change: 3.1, trend: 'up', target: 95, period: 'Score out of 100' },
    customerGrowth: { value: 932, change: 5.7, trend: 'up', target: 1000, period: 'Total Customers' },
    inventoryHealth: { value: 94, change: -2.1, trend: 'down', target: 98, period: 'Score out of 100' },
  };

  const revenueTrend = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    actual: [142300, 139450, 156780, 148900, 162340, 171200, 168900, 184500],
    forecast: [145000, 142000, 158000, 152000, 165000, 174000, 172000, 188000],
    insight: 'Revenue shows consistent growth with 12.5% increase month-over-month. Q3 projected to exceed targets.',
  };

  const salesForecast = {
    labels: ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb'],
    predicted: [192000, 198500, 205000, 215000, 195000, 188000],
    confidence: [87, 85, 82, 78, 75, 72],
    insight: 'Sales expected to peak in December due to holiday season. Prepare inventory 4 weeks ahead.',
  };

  const customerGrowth = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    newCustomers: [45, 52, 48, 61, 58, 67, 72, 78],
    churned: [12, 15, 11, 18, 14, 16, 13, 15],
    retention: [87, 85, 88, 84, 86, 85, 88, 87],
    insight: 'Customer retention stable at 87%. New customer acquisition up 15% from Q2.',
  };

  const productPerformance = [
    { name: 'Premium Rice 25kg', revenue: 48500, units: 1617, margin: 28, trend: 'up' },
    { name: 'Cooking Oil 5L', revenue: 38200, units: 1273, margin: 25, trend: 'up' },
    { name: 'Instant Noodles 30pk', revenue: 22100, units: 884, margin: 32, trend: 'stable' },
    { name: 'Fish Sauce 700ml', revenue: 18900, units: 1260, margin: 35, trend: 'up' },
    { name: 'Sugar 1kg', revenue: 12400, units: 4133, margin: 18, trend: 'down' },
  ];

  const inventoryHealth = {
    totalProducts: 418,
    inStock: 395,
    lowStock: 18,
    outOfStock: 5,
    turnoverRate: 9.2,
    daysOfSupply: 28,
    insight: 'Inventory health at 94%. 5 items critically low. Recommend immediate reorder for Sugar, Tea, and Salt.',
  };

  const insights = [
    { id: 1, insight: 'Revenue grew 12.5% this month, exceeding the target by $8,780. Premium Rice and Cooking Oil drive 55% of total revenue.', category: 'Finance', priority: 'High', confidence: 95, date: '2026-08-26', actions: ['View Report', 'Export'] },
    { id: 2, insight: 'Customer retention rate improved to 87%. Top 10 customers generate 42% of revenue. Consider VIP loyalty program.', category: 'Customers', priority: 'High', confidence: 92, date: '2026-08-26', actions: ['View Customers', 'Create Campaign'] },
    { id: 3, insight: '5 products are out of stock. Sugar 1kg and Tea 100ct need immediate reorder to prevent lost sales.', category: 'Inventory', priority: 'High', confidence: 98, date: '2026-08-26', actions: ['Reorder Now', 'View Inventory'] },
    { id: 4, insight: 'Sales forecast shows 10.1% growth next month. December peak expected at $215,000. Start holiday inventory planning.', category: 'Sales', priority: 'Medium', confidence: 87, date: '2026-08-25', actions: ['View Forecast', 'Plan Inventory'] },
    { id: 5, insight: 'Net profit margin at 27.3%, up 2.3% from last month. Operating costs reduced by 4.6% through efficiency gains.', category: 'Finance', priority: 'Medium', confidence: 94, date: '2026-08-25', actions: ['View Analysis', 'Export'] },
    { id: 6, insight: 'New customer acquisition up 15% this quarter. Marketing campaign ROI at 3.2x. Recommend increasing budget by 20%.', category: 'Marketing', priority: 'Medium', confidence: 88, date: '2026-08-24', actions: ['View Campaigns', 'Adjust Budget'] },
    { id: 7, insight: 'Inventory turnover rate at 9.2x, above industry average of 8x. Days of supply at 28 days.', category: 'Operations', priority: 'Low', confidence: 91, date: '2026-08-24', actions: ['View Details', 'Optimize'] },
    { id: 8, insight: 'Acme Supply Co. offers 8% volume discount for orders over 200 units. Potential annual savings: $3,200.', category: 'Operations', priority: 'Low', confidence: 85, date: '2026-08-23', actions: ['Contact Supplier', 'View Terms'] },
    { id: 9, insight: 'Cooking Oil 5L priced 12% below market average. Consider 5% price increase for additional $4,800 annual revenue.', category: 'Sales', priority: 'Medium', confidence: 78, date: '2026-08-23', actions: ['View Pricing', 'Simulate'] },
    { id: 10, insight: 'Customer churn rate at 3.2%, below target of 5%. Win-back campaign recovered 12 at-risk customers this month.', category: 'Customers', priority: 'Low', confidence: 90, date: '2026-08-22', actions: ['View Campaign', 'Analyze'] },
  ];

  const insightsSummary = {
    total: insights.length,
    high: insights.filter((i) => i.priority === 'High').length,
    medium: insights.filter((i) => i.priority === 'Medium').length,
    low: insights.filter((i) => i.priority === 'Low').length,
  };

  const predictions = {
    sales: { nextMonth: 192000, confidence: 87, growth: 10.1 },
    revenue: { nextMonth: 198500, confidence: 85, growth: 8.2 },
    inventory: { reorderItems: 5, estimatedCost: 1850, daysUntilStockout: 7 },
    customers: { projectedGrowth: 78, retentionRate: 87, newTarget: 1000 },
  };

  return delay({
    kpis,
    revenueTrend,
    salesForecast,
    customerGrowth,
    productPerformance,
    inventoryHealth,
    insights,
    insightsSummary,
    predictions,
  });
}

export async function getRecommendations() {
  const recommendations = [
    {
      id: 1,
      title: 'Restock Low Inventory Items',
      description: 'Sugar 1kg and Tea 100ct are at critical levels. Reorder immediately to avoid stockouts.',
      category: 'Inventory',
      priority: 'High',
      impact_score: 92,
      status: 'Pending',
      created_at: '2026-08-25T10:30:00Z',
      ai_confidence: 95,
      estimated_impact: 'Prevent $2,400 in lost sales',
    },
    {
      id: 2,
      title: 'Launch VIP Customer Loyalty Program',
      description: 'Top 20% of customers generate 68% of revenue. Implement a tiered rewards program to increase retention.',
      category: 'Customers',
      priority: 'High',
      impact_score: 88,
      status: 'In Progress',
      created_at: '2026-08-24T14:15:00Z',
      ai_confidence: 89,
      estimated_impact: 'Increase retention by 15%',
    },
    {
      id: 3,
      title: 'Promote Bundle Deal: Rice + Oil',
      description: 'Customers who bought Premium Rice 25kg have 73% likelihood of purchasing Cooking Oil 5L.',
      category: 'Sales',
      priority: 'Medium',
      impact_score: 76,
      status: 'Pending',
      created_at: '2026-08-23T09:45:00Z',
      ai_confidence: 82,
      estimated_impact: 'Increase avg order by $12',
    },
    {
      id: 4,
      title: 'Re-engage Inactive Customers',
      description: '12 customers have not purchased in 60+ days. Send personalized win-back emails with 15% discount.',
      category: 'Marketing',
      priority: 'Medium',
      impact_score: 71,
      status: 'Pending',
      created_at: '2026-08-22T11:20:00Z',
      ai_confidence: 78,
      estimated_impact: 'Recover $1,800 revenue',
    },
    {
      id: 5,
      title: 'Negotiate Better Terms with Acme Supply',
      description: 'Acme Supply Co. offers volume discounts. Current order volume qualifies for 8% price reduction.',
      category: 'Purchasing',
      priority: 'Medium',
      impact_score: 68,
      status: 'Pending',
      created_at: '2026-08-21T16:00:00Z',
      ai_confidence: 85,
      estimated_impact: 'Save $3,200 annually',
    },
    {
      id: 6,
      title: 'Optimize Product Pricing',
      description: 'Cooking Oil 5L is priced 12% below market average. Consider a modest price increase.',
      category: 'Finance',
      priority: 'Low',
      impact_score: 54,
      status: 'Pending',
      created_at: '2026-08-20T13:30:00Z',
      ai_confidence: 72,
      estimated_impact: 'Increase margin by 5%',
    },
    {
      id: 7,
      title: 'Cross-sell Tea to Rice Buyers',
      description: '32% of rice customers have not purchased tea. Targeted promotion could drive incremental sales.',
      category: 'Sales',
      priority: 'Low',
      impact_score: 48,
      status: 'Completed',
      created_at: '2026-08-19T10:15:00Z',
      ai_confidence: 68,
      estimated_impact: 'Generate $960 new revenue',
    },
    {
      id: 8,
      title: 'Reduce Packaging Waste',
      description: 'Switch to bulk packaging for high-volume items. Potential to reduce costs by 12%.',
      category: 'Finance',
      priority: 'Low',
      impact_score: 42,
      status: 'Pending',
      created_at: '2026-08-18T09:00:00Z',
      ai_confidence: 65,
      estimated_impact: 'Save $1,100 annually',
    },
    {
      id: 9,
      title: 'Expand Product Line: Organic Category',
      description: 'Market trends show 23% growth in organic products. Consider adding organic alternatives.',
      category: 'Sales',
      priority: 'Medium',
      impact_score: 65,
      status: 'Pending',
      created_at: '2026-08-17T14:45:00Z',
      ai_confidence: 74,
      estimated_impact: 'Capture $8,500 new market',
    },
    {
      id: 10,
      title: 'Implement Automated Reordering',
      description: 'Set up automatic reorder triggers when stock falls below minimum levels.',
      category: 'Inventory',
      priority: 'Medium',
      impact_score: 72,
      status: 'In Progress',
      created_at: '2026-08-16T11:30:00Z',
      ai_confidence: 88,
      estimated_impact: 'Reduce stockouts by 80%',
    },
  ];

  const summary = {
    total: recommendations.length,
    high: recommendations.filter((r) => r.priority === 'High').length,
    medium: recommendations.filter((r) => r.priority === 'Medium').length,
    low: recommendations.filter((r) => r.priority === 'Low').length,
    pending: recommendations.filter((r) => r.status === 'Pending').length,
    inProgress: recommendations.filter((r) => r.status === 'In Progress').length,
    completed: recommendations.filter((r) => r.status === 'Completed').length,
  };

  return delay({ recommendations, summary });
}

const chatResponses = {
  sales: {
    "show today's sales": "## Today's Sales Report\n\n**Total Revenue:** $12,450.00\n**Orders:** 47\n**Average Order Value:** $264.89\n\n### Top Products\n| Product | Units Sold | Revenue |\n|---------|-----------|--------|\n| Premium Rice 25kg | 12 | $1,800 |\n| Cooking Oil 5L | 8 | $840 |\n| Sugar 1kg | 15 | $450 |\n\n### Hourly Breakdown\n- **Peak Hours:** 10:00 AM - 12:00 PM (35% of sales)\n- **Slow Hours:** 2:00 PM - 4:00 PM\n\n*Recommendation: Consider running promotions during slow hours to boost traffic.*",
    "show revenue summary": "## Revenue Summary\n\n### This Month\n**Total Revenue:** $156,780.00\n**Growth:** +12.5% vs last month\n**Target:** $180,000 (87% achieved)\n\n### Revenue by Category\n```json\n{\n  \"Groceries\": \"$98,450\",\n  \"Beverages\": \"$32,120\",\n  \"Household\": \"$26,210\"\n}\n```\n\n### Revenue Trend\n📈 **Steady growth** over the past 3 months\n- January: $142,300\n- February: $139,450\n- March: $156,780\n\n*Insight: Grocery category drives 63% of total revenue.*",
    "predict next month's sales": "## Sales Prediction - Next Month\n\n### AI Forecast\n**Predicted Revenue:** $172,500\n**Confidence Level:** 87%\n**Growth Rate:** +10.1%\n\n### Key Drivers\n1. **Seasonal Increase** - Expected 15% uptick in beverages\n2. **New Product Launch** - Organic line launch projected to add $8,200\n3. **Customer Retention** - VIP program expected to boost repeat purchases\n\n### Risk Factors\n- Supply chain delays (20% probability)\n- Competitor promotions (15% impact)\n\n### Recommendations\n- Increase inventory for high-demand items\n- Launch marketing campaign 2 weeks before peak\n- Monitor competitor pricing weekly",
  },
  inventory: {
    "which products are low in stock": "## Low Stock Alert 🚨\n\n### Critical Items (Reorder Immediately)\n| Product | Current Stock | Min Required | Status |\n|---------|--------------|--------------|--------|\n| Sugar 1kg | 3 | 50 | 🔴 Critical |\n| Tea 100ct | 8 | 40 | 🔴 Critical |\n| Salt 500g | 12 | 30 | 🟠 Warning |\n\n### Reorder Recommendations\n```bash\n# Priority reorders\nSugar 1kg: Order 100 units ($300)\nTea 100ct: Order 80 units ($240)\nSalt 500g: Order 50 units ($125)\n```\n\n**Total Reorder Cost:** $665\n**Expected Delivery:** 3-5 business days\n\n*Action: Contact suppliers immediately for emergency restock.*",
    "what should i restock": "## Restock Recommendations\n\n### Immediate Action Required\n**1. Sugar 1kg** - 3 units left\n   - Reorder: 100 units\n   - Supplier: Acme Supply Co.\n   - Cost: $300\n\n**2. Tea 100ct** - 8 units left\n   - Reorder: 80 units\n   - Supplier: Global Traders\n   - Cost: $240\n\n### Upcoming Restock (Next 7 Days)\n- Cooking Oil 5L: 15 units remaining\n- Premium Rice 25kg: 22 units remaining\n\n### Bulk Order Opportunity\nOrdering 200+ units from Acme Supply qualifies for **8% discount**.\n\n*Estimated savings with bulk order: $53.20*",
  },
  customers: {
    "who are my top customers": "## Top 10 Customers\n\n| Rank | Customer | Total Spent | Orders | Last Order |\n|------|----------|-------------|--------|------------|\n| 1 | John Smith | $12,450 | 45 | Today |\n| 2 | Maria Garcia | $9,820 | 38 | Yesterday |\n| 3 | David Chen | $8,340 | 32 | 2 days ago |\n| 4 | Sarah Johnson | $7,210 | 28 | 3 days ago |\n| 5 | Michael Brown | $6,890 | 25 | Today |\n\n### Customer Insights\n- **Top 10** generate 42% of total revenue\n- **Average Lifetime Value:** $8,245\n- **Retention Rate:** 87%\n\n### VIP Status\n🥇 **Platinum:** 3 customers\n🥈 **Gold:** 7 customers\n🥉 **Silver:** 15 customers\n\n*Recommendation: Launch exclusive VIP rewards program for top customers.*",
  },
  reports: {
    "generate a weekly kpi report": "## Weekly KPI Report\n\n**Period:** Aug 19 - Aug 25, 2026\n\n### Financial Metrics\n| Metric | Target | Actual | Status |\n|--------|--------|--------|--------|\n| Revenue | $45,000 | $48,230 | ✅ +7.2% |\n| Profit Margin | 25% | 27.3% | ✅ +2.3% |\n| Operating Costs | $12,000 | $11,450 | ✅ -4.6% |\n\n### Operational Metrics\n| Metric | Target | Actual | Status |\n|--------|--------|--------|--------|\n| Order Fulfillment | 98% | 96.5% | ⚠️ -1.5% |\n| Customer Satisfaction | 4.5/5 | 4.7/5 | ✅ +0.2 |\n| Inventory Turnover | 8x | 9.2x | ✅ +1.2 |\n\n### Customer Metrics\n- **New Customers:** 23 (Target: 20) ✅\n- **Repeat Rate:** 78% (Target: 75%) ✅\n- **Churn Rate:** 3.2% (Target: <5%) ✅\n\n### Summary\n**Overall Performance:** Excellent 🎯\nAll KPIs met or exceeded targets this week.",
  },
  predictions: {
    "predict next month's sales": "## Sales Prediction - Next Month\n\n### AI Forecast\n**Predicted Revenue:** $172,500\n**Confidence Level:** 87%\n**Growth Rate:** +10.1%\n\n### Seasonal Analysis\n- Historical data shows **15% increase** in September\n- Beverage sales typically peak\n- Back-to-school season boost expected\n\n### Product Predictions\n| Product | Predicted Demand | Growth |\n|---------|-----------------|--------|\n| Beverages | +18% | High |\n| Snacks | +12% | Medium |\n| Household | +8% | Low |\n\n### Risk Assessment\n🟢 **Low Risk:** Stable supplier relationships\n🟡 **Medium Risk:** Potential supply chain delays\n🟢 **Low Risk:** Customer demand stable\n\n*Confidence based on 24 months of historical data and current market trends.*",
  },
  general: {
    default: "I'm your AI Business Assistant! I can help you with:\n\n### 📊 Sales & Revenue\n- \"Show today's sales\"\n- \"What's my revenue this month?\"\n- \"Predict next month's sales\"\n\n### 📦 Inventory\n- \"Which products are low in stock?\"\n- \"What should I restock?\"\n\n### 👥 Customers\n- \"Who are my top customers?\"\n- \"Show customer retention rate\"\n\n### 📈 Reports\n- \"Generate a weekly KPI report\"\n- \"Show profit analysis\"\n\n### 💡 Recommendations\n- \"What should I do to improve?\"\n- \"Give me business recommendations\"\n\nJust ask me anything about your business data!",
  },
};

function findBestMatch(message) {
  const lowerMessage = message.toLowerCase().trim();
  
  for (const [category, responses] of Object.entries(chatResponses)) {
    if (category === 'general') continue;
    for (const [key, response] of Object.entries(responses)) {
      if (lowerMessage.includes(key) || key.includes(lowerMessage)) {
        return response;
      }
    }
  }
  
  if (lowerMessage.includes('sales') || lowerMessage.includes('revenue') || lowerMessage.includes('today')) {
    return chatResponses.sales["show today's sales"];
  }
  if (lowerMessage.includes('inventory') || lowerMessage.includes('stock') || lowerMessage.includes('restock')) {
    return chatResponses.inventory["which products are low in stock"];
  }
  if (lowerMessage.includes('customer') || lowerMessage.includes('top')) {
    return chatResponses.customers["who are my top customers"];
  }
  if (lowerMessage.includes('report') || lowerMessage.includes('kpi')) {
    return chatResponses.reports["generate a weekly kpi report"];
  }
  if (lowerMessage.includes('predict') || lowerMessage.includes('forecast')) {
    return chatResponses.predictions["predict next month's sales"];
  }
  
  return chatResponses.general.default;
}

export async function chat(message, history = []) {
  const reply = findBestMatch(message);
  return delay({ 
    reply, 
    history: [...history, { role: 'user', content: message }, { role: 'assistant', content: reply }],
    timestamp: new Date().toISOString(),
  });
}
