/* Centralized mock data for Phase 16.5 UI. Intentionally local only — no API
   calls. Designed to be replaced later by an API service layer. */

export const dashboardSummary = {
  totalSales: 48250.75,
  totalOrders: 1284,
  totalCustomers: 932,
  totalProducts: 418,
  lowStock: 23,
};

export const salesOverview = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
  data: [3200, 4100, 3800, 5200, 6100, 5700, 7400, 8200],
};

export const recentOrders = [
  { id: 'ORD-10241', customer: 'Sokha Meas', date: '2026-08-21', amount: 142.5, status: 'Completed' },
  { id: 'ORD-10240', customer: 'Dara Chan', date: '2026-08-21', amount: 89.0, status: 'Pending' },
  { id: 'ORD-10239', customer: 'Vannida Im', date: '2026-08-20', amount: 320.75, status: 'Completed' },
  { id: 'ORD-10238', customer: 'Sophea Ly', date: '2026-08-20', amount: 56.25, status: 'Processing' },
  { id: 'ORD-10237', customer: 'Bunna Khy', date: '2026-08-19', amount: 210.0, status: 'Cancelled' },
];

export const topProducts = [
  { name: 'Premium Rice 25kg', sku: 'PR-25', sold: 412, revenue: 12360 },
  { name: 'Cooking Oil 5L', sku: 'CO-5', sold: 358, revenue: 10740 },
  { name: 'Sugar 1kg', sku: 'SG-1', sold: 302, revenue: 906 },
  { name: 'Fish Sauce 700ml', sku: 'FS-7', sold: 274, revenue: 4110 },
  { name: 'Instant Noodles 30pk', sku: 'IN-30', sold: 251, revenue: 6275 },
];

export const lowStock = [
  { name: 'Sugar 1kg', sku: 'SG-1', stock: 8, min: 40 },
  { name: 'Salt 500g', sku: 'SL-05', stock: 5, min: 30 },
  { name: 'Dish Soap 1L', sku: 'DS-1', stock: 3, min: 25 },
  { name: 'Tea 100ct', sku: 'TE-100', stock: 0, min: 20 },
];

export const sales = [
  {
    id: 1, invoice: 'INV-2041', customer: 'Sokha Meas', customer_id: 1, customer_email: 'sokha@example.com', user_name: 'Admin User',
    date: '2026-08-21', datetime: '2026-08-21T09:15:00', created_at: '2026-08-21T09:15:00',
    items: 4, items_count: 4, total: 142.5, subtotal: 142.5, discount: 0, tax: 0,
    payment: 'Paid', payment_method: 'Cash', status: 'Completed',
    lineItems: [
      { name: 'Premium Rice 25kg', quantity: 2, unit_price: 30.0, total: 60.0 },
      { name: 'Cooking Oil 5L', quantity: 1, unit_price: 30.0, total: 30.0 },
      { name: 'Sugar 1kg', quantity: 4, unit_price: 3.0, total: 12.0 },
      { name: 'Mineral Water 1.5L', quantity: 5, unit_price: 0.8, total: 4.0 },
    ],
  },
  {
    id: 2, invoice: 'INV-2040', customer: 'Dara Chan', customer_id: 2, customer_email: 'dara@example.com', user_name: 'Staff User',
    date: '2026-08-21', datetime: '2026-08-21T10:30:00', created_at: '2026-08-21T10:30:00',
    items: 2, items_count: 2, total: 89.0, subtotal: 89.0, discount: 0, tax: 0,
    payment: 'Pending', payment_method: 'Card', status: 'Pending',
    lineItems: [
      { name: 'Premium Rice 25kg', quantity: 2, unit_price: 30.0, total: 60.0 },
      { name: 'Cooking Oil 5L', quantity: 1, unit_price: 30.0, total: 30.0 },
    ],
  },
  {
    id: 3, invoice: 'INV-2039', customer: 'Vannida Im', customer_id: 3, customer_email: 'vannida@example.com', user_name: 'Admin User',
    date: '2026-08-20', datetime: '2026-08-20T14:45:00', created_at: '2026-08-20T14:45:00',
    items: 7, items_count: 7, total: 320.75, subtotal: 320.75, discount: 0, tax: 0,
    payment: 'Paid', payment_method: 'Cash', status: 'Completed',
    lineItems: [
      { name: 'Premium Rice 25kg', quantity: 5, unit_price: 30.0, total: 150.0 },
      { name: 'Instant Noodles 30pk', quantity: 2, unit_price: 25.0, total: 50.0 },
      { name: 'Mineral Water 1.5L', quantity: 10, unit_price: 0.8, total: 8.0 },
      { name: 'Sugar 1kg', quantity: 15, unit_price: 3.0, total: 45.0 },
      { name: 'Salt 500g', quantity: 5, unit_price: 1.2, total: 6.0 },
      { name: 'Tea 100ct', quantity: 2, unit_price: 4.5, total: 9.0 },
      { name: 'Dish Soap 1L', quantity: 2, unit_price: 3.8, total: 7.6 },
    ],
  },
  {
    id: 4, invoice: 'INV-2038', customer: 'Sophea Ly', customer_id: 4, customer_email: 'sophea@example.com', user_name: 'Staff User',
    date: '2026-08-20', datetime: '2026-08-20T11:20:00', created_at: '2026-08-20T11:20:00',
    items: 1, items_count: 1, total: 56.25, subtotal: 56.25, discount: 0, tax: 0,
    payment: 'Refunded', payment_method: 'Card', status: 'Cancelled',
    lineItems: [
      { name: 'Cooking Oil 5L', quantity: 1, unit_price: 30.0, total: 30.0 },
    ],
  },
  {
    id: 5, invoice: 'INV-2037', customer: 'Bunna Khy', customer_id: 5, customer_email: 'bunna@example.com', user_name: 'Admin User',
    date: '2026-08-19', datetime: '2026-08-19T08:00:00', created_at: '2026-08-19T08:00:00',
    items: 3, items_count: 3, total: 210.0, subtotal: 210.0, discount: 0, tax: 0,
    payment: 'Paid', payment_method: 'Cash', status: 'Completed',
    lineItems: [
      { name: 'Premium Rice 25kg', quantity: 3, unit_price: 30.0, total: 90.0 },
      { name: 'Cooking Oil 5L', quantity: 2, unit_price: 30.0, total: 60.0 },
      { name: 'Tea 100ct', quantity: 1, unit_price: 4.5, total: 4.5 },
    ],
  },
  {
    id: 6, invoice: 'INV-2036', customer: 'Meanita Oun', customer_id: 6, customer_email: 'meanita@example.com', user_name: 'Staff User',
    date: '2026-08-19', datetime: '2026-08-19T15:10:00', created_at: '2026-08-19T15:10:00',
    items: 5, items_count: 5, total: 178.4, subtotal: 178.4, discount: 0, tax: 0,
    payment: 'Partial', payment_method: 'Credit', status: 'Processing',
    lineItems: [
      { name: 'Sugar 1kg', quantity: 10, unit_price: 3.0, total: 30.0 },
      { name: 'Salt 500g', quantity: 10, unit_price: 1.2, total: 12.0 },
      { name: 'Dish Soap 1L', quantity: 5, unit_price: 3.8, total: 19.0 },
      { name: 'Mineral Water 1.5L', quantity: 40, unit_price: 0.8, total: 32.0 },
      { name: 'Tea 100ct', quantity: 4, unit_price: 4.5, total: 18.0 },
    ],
  },
  {
    id: 7, invoice: 'INV-2035', customer: 'Rithy Eng', customer_id: 7, customer_email: 'rithy@example.com', user_name: 'Admin User',
    date: '2026-08-18', datetime: '2026-08-18T13:25:00', created_at: '2026-08-18T13:25:00',
    items: 2, items_count: 2, total: 64.0, subtotal: 64.0, discount: 0, tax: 0,
    payment: 'Paid', payment_method: 'Mobile Payment', status: 'Completed',
    lineItems: [
      { name: 'Instant Noodles 30pk', quantity: 2, unit_price: 25.0, total: 50.0 },
      { name: 'Mineral Water 1.5L', quantity: 5, unit_price: 0.8, total: 4.0 },
    ],
  },
  {
    id: 8, invoice: 'INV-2034', customer: 'Chanthou Pich', customer_id: 8, customer_email: 'chanthou@example.com', user_name: 'Staff User',
    date: '2026-08-18', datetime: '2026-08-18T16:40:00', created_at: '2026-08-18T16:40:00',
    items: 6, items_count: 6, total: 295.3, subtotal: 295.3, discount: 0, tax: 0,
    payment: 'Pending', payment_method: 'Bank Transfer', status: 'Pending',
    lineItems: [
      { name: 'Premium Rice 25kg', quantity: 6, unit_price: 30.0, total: 180.0 },
      { name: 'Cooking Oil 5L', quantity: 2, unit_price: 30.0, total: 60.0 },
      { name: 'Sugar 1kg', quantity: 5, unit_price: 3.0, total: 15.0 },
      { name: 'Salt 500g', quantity: 5, unit_price: 1.2, total: 6.0 },
      { name: 'Tea 100ct', quantity: 3, unit_price: 4.5, total: 13.5 },
      { name: 'Dish Soap 1L', quantity: 5, unit_price: 3.8, total: 19.0 },
    ],
  },
];

export const products = [
  { name: 'Premium Rice 25kg', sku: 'PR-25', category: 'Food', description: 'High-quality premium long-grain rice in a 25kg sack.', price: 30.0, stock: 210, status: 'In Stock', image_url: 'https://picsum.photos/seed/rice/400/400' },
  { name: 'Cooking Oil 5L', sku: 'CO-5', category: 'Food', description: 'Pure refined cooking oil, 5 litre bottle.', price: 30.0, stock: 64, status: 'In Stock', image_url: 'https://picsum.photos/seed/oil/400/400' },
  { name: 'Sugar 1kg', sku: 'SG-1', category: 'Food', description: 'Fine white granulated sugar, 1kg pack.', price: 3.0, stock: 8, status: 'Low Stock', image_url: 'https://picsum.photos/seed/sugar/400/400' },
  { name: 'Salt 500g', sku: 'SL-05', category: 'Food', description: 'Iodized table salt, 500g pack.', price: 1.2, stock: 5, status: 'Low Stock', image_url: 'https://picsum.photos/seed/salt/400/400' },
  { name: 'Tea 100ct', sku: 'TE-100', category: 'Beverage', description: 'Assorted black tea, 100 tea bags.', price: 4.5, stock: 0, status: 'Out of Stock', image_url: 'https://picsum.photos/seed/tea/400/400' },
  { name: 'Dish Soap 1L', sku: 'DS-1', category: 'Household', description: 'Lemon-scented dish washing liquid, 1 litre.', price: 3.8, stock: 3, status: 'Low Stock', image_url: 'https://picsum.photos/seed/soap/400/400' },
  { name: 'Instant Noodles 30pk', sku: 'IN-30', category: 'Food', description: 'Instant noodles combo pack, 30 pieces.', price: 25.0, stock: 130, status: 'In Stock', image_url: 'https://picsum.photos/seed/noodles/400/400' },
  { name: 'Mineral Water 1.5L', sku: 'MW-15', category: 'Beverage', description: 'Natural mineral drinking water, 1.5 litre bottle.', price: 0.8, stock: 340, status: 'In Stock', image_url: 'https://picsum.photos/seed/water/400/400' },
];

export const inventory = [
  { id: 'INV-001', product_id: 1, product: 'Premium Rice 25kg', image_url: 'https://picsum.photos/seed/rice/400/400', sku: 'PR-25', category: 'Food', current: 210, min: 60, status: 'In Stock', updated: '2026-08-21' },
  { id: 'INV-002', product_id: 2, product: 'Cooking Oil 5L', image_url: 'https://picsum.photos/seed/oil/400/400', sku: 'CO-5', category: 'Food', current: 64, min: 50, status: 'In Stock', updated: '2026-08-21' },
  { id: 'INV-003', product_id: 3, product: 'Sugar 1kg', image_url: 'https://picsum.photos/seed/sugar/400/400', sku: 'SG-1', category: 'Food', current: 8, min: 40, status: 'Low Stock', updated: '2026-08-20' },
  { id: 'INV-004', product_id: 4, product: 'Salt 500g', image_url: 'https://picsum.photos/seed/salt/400/400', sku: 'SL-05', category: 'Food', current: 5, min: 30, status: 'Low Stock', updated: '2026-08-20' },
  { id: 'INV-005', product_id: 5, product: 'Tea 100ct', image_url: 'https://picsum.photos/seed/tea/400/400', sku: 'TE-100', category: 'Beverage', current: 0, min: 20, status: 'Out of Stock', updated: '2026-08-19' },
  { id: 'INV-006', product_id: 6, product: 'Dish Soap 1L', image_url: 'https://picsum.photos/seed/soap/400/400', sku: 'DS-1', category: 'Household', current: 3, min: 25, status: 'Low Stock', updated: '2026-08-19' },
  { id: 'INV-007', product_id: 7, product: 'Mineral Water 1.5L', image_url: 'https://picsum.photos/seed/water/400/400', sku: 'MW-15', category: 'Beverage', current: 340, min: 100, status: 'In Stock', updated: '2026-08-18' },
  { id: 'INV-008', product_id: 8, product: 'Instant Noodles 30pk', image_url: 'https://picsum.photos/seed/noodles/400/400', sku: 'IN-30', category: 'Food', current: 130, min: 40, status: 'In Stock', updated: '2026-08-18' },
  { id: 'INV-009', product_id: 9, product: 'Fish Sauce 700ml', image_url: 'https://picsum.photos/seed/fishsauce/400/400', sku: 'FS-7', category: 'Food', current: 45, min: 20, status: 'In Stock', updated: '2026-08-17' },
  { id: 'INV-010', product_id: 10, product: 'Soy Sauce 500ml', image_url: 'https://picsum.photos/seed/soysauce/400/400', sku: 'SS-5', category: 'Food', current: 12, min: 15, status: 'Low Stock', updated: '2026-08-17' },
];

export const customers = [
  { id: 1, name: 'Sokha Meas', email: 'sokha@example.com', phone: '+855 12 345 678', orders: 24, spent: 1840.5, last: '2026-08-21', status: 'Active' },
  { id: 2, name: 'Dara Chan', email: 'dara@example.com', phone: '+855 92 111 222', orders: 12, spent: 760.0, last: '2026-08-21', status: 'Active' },
  { id: 3, name: 'Vannida Im', email: 'vannida@example.com', phone: '+855 15 333 444', orders: 31, spent: 2410.75, last: '2026-08-20', status: 'Active' },
  { id: 4, name: 'Sophea Ly', email: 'sophea@example.com', phone: '+855 77 555 666', orders: 3, spent: 142.25, last: '2026-08-20', status: 'New' },
  { id: 5, name: 'Bunna Khy', email: 'bunna@example.com', phone: '+855 10 777 888', orders: 0, spent: 0, last: '—', status: 'Inactive' },
];

export const orders = [
  {
    id: 'ORD-10241', customer: 'Sokha Meas', date: '2026-08-21', items: 4, total: 142.5, subtotal: 142.5, discount: 0, tax: 0,
    payment: 'Paid', status: 'Completed',
    lineItems: [
      { name: 'Premium Rice 25kg', quantity: 2, unit_price: 30.0, total: 60.0 },
      { name: 'Cooking Oil 5L', quantity: 1, unit_price: 30.0, total: 30.0 },
      { name: 'Sugar 1kg', quantity: 4, unit_price: 3.0, total: 12.0 },
      { name: 'Mineral Water 1.5L', quantity: 5, unit_price: 0.8, total: 4.0 },
    ],
  },
  {
    id: 'ORD-10240', customer: 'Dara Chan', date: '2026-08-21', items: 2, total: 89.0, subtotal: 89.0, discount: 0, tax: 0,
    payment: 'Pending', status: 'Pending',
    lineItems: [
      { name: 'Premium Rice 25kg', quantity: 2, unit_price: 30.0, total: 60.0 },
      { name: 'Cooking Oil 5L', quantity: 1, unit_price: 30.0, total: 30.0 },
    ],
  },
  {
    id: 'ORD-10239', customer: 'Vannida Im', date: '2026-08-20', items: 7, total: 320.75, subtotal: 320.75, discount: 0, tax: 0,
    payment: 'Paid', status: 'Completed',
    lineItems: [
      { name: 'Premium Rice 25kg', quantity: 5, unit_price: 30.0, total: 150.0 },
      { name: 'Instant Noodles 30pk', quantity: 2, unit_price: 25.0, total: 50.0 },
      { name: 'Mineral Water 1.5L', quantity: 10, unit_price: 0.8, total: 8.0 },
      { name: 'Sugar 1kg', quantity: 15, unit_price: 3.0, total: 45.0 },
      { name: 'Salt 500g', quantity: 5, unit_price: 1.2, total: 6.0 },
      { name: 'Tea 100ct', quantity: 2, unit_price: 4.5, total: 9.0 },
      { name: 'Dish Soap 1L', quantity: 2, unit_price: 3.8, total: 7.6 },
    ],
  },
  {
    id: 'ORD-10238', customer: 'Sophea Ly', date: '2026-08-20', items: 1, total: 56.25, subtotal: 56.25, discount: 0, tax: 0,
    payment: 'Refunded', status: 'Cancelled',
    lineItems: [
      { name: 'Cooking Oil 5L', quantity: 1, unit_price: 30.0, total: 30.0 },
    ],
  },
  {
    id: 'ORD-10237', customer: 'Bunna Khy', date: '2026-08-19', items: 3, total: 210.0, subtotal: 210.0, discount: 0, tax: 0,
    payment: 'Paid', status: 'Completed',
    lineItems: [
      { name: 'Premium Rice 25kg', quantity: 3, unit_price: 30.0, total: 90.0 },
      { name: 'Cooking Oil 5L', quantity: 2, unit_price: 30.0, total: 60.0 },
      { name: 'Tea 100ct', quantity: 1, unit_price: 4.5, total: 4.5 },
    ],
  },
  {
    id: 'ORD-10236', customer: 'Meanita Oun', date: '2026-08-19', items: 5, total: 178.4, subtotal: 178.4, discount: 0, tax: 0,
    payment: 'Partial', status: 'Processing',
    lineItems: [
      { name: 'Sugar 1kg', quantity: 10, unit_price: 3.0, total: 30.0 },
      { name: 'Salt 500g', quantity: 10, unit_price: 1.2, total: 12.0 },
      { name: 'Dish Soap 1L', quantity: 5, unit_price: 3.8, total: 19.0 },
      { name: 'Mineral Water 1.5L', quantity: 40, unit_price: 0.8, total: 32.0 },
      { name: 'Tea 100ct', quantity: 4, unit_price: 4.5, total: 18.0 },
    ],
  },
  {
    id: 'ORD-10235', customer: 'Rithy Eng', date: '2026-08-18', items: 2, total: 64.0, subtotal: 64.0, discount: 0, tax: 0,
    payment: 'Paid', status: 'Completed',
    lineItems: [
      { name: 'Instant Noodles 30pk', quantity: 2, unit_price: 25.0, total: 50.0 },
      { name: 'Mineral Water 1.5L', quantity: 5, unit_price: 0.8, total: 4.0 },
    ],
  },
  {
    id: 'ORD-10234', customer: 'Chanthou Pich', date: '2026-08-18', items: 6, total: 295.3, subtotal: 295.3, discount: 0, tax: 0,
    payment: 'Pending', status: 'Pending',
    lineItems: [
      { name: 'Premium Rice 25kg', quantity: 6, unit_price: 30.0, total: 180.0 },
      { name: 'Cooking Oil 5L', quantity: 2, unit_price: 30.0, total: 60.0 },
      { name: 'Sugar 1kg', quantity: 5, unit_price: 3.0, total: 15.0 },
      { name: 'Salt 500g', quantity: 5, unit_price: 1.2, total: 6.0 },
      { name: 'Tea 100ct', quantity: 3, unit_price: 4.5, total: 13.5 },
      { name: 'Dish Soap 1L', quantity: 5, unit_price: 3.8, total: 19.0 },
    ],
  },
];

export const CATEGORIES = ['Food', 'Beverage', 'Household', 'Electronics'];
export const ORDER_STATUSES = ['Completed', 'Pending', 'Processing', 'Cancelled'];
export const STOCK_STATUSES = ['In Stock', 'Low Stock', 'Out of Stock'];
export const PRODUCT_STATUSES = ['In Stock', 'Low Stock', 'Out of Stock'];
export const CUSTOMER_STATUSES = ['Active', 'New', 'Inactive'];
