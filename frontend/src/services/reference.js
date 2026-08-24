// Reference / enumerable data shared across the app (option lists, statuses).
// Previously lived in data/mock.js; extracted so forms and the data layer
// share a single source of truth.

import {
  CATEGORIES,
  ORDER_STATUSES,
  STOCK_STATUSES,
  PRODUCT_STATUSES,
  CUSTOMER_STATUSES,
} from '../data/mock.js';

export const PAYMENT_STATUSES = ['Paid', 'Pending', 'Partial', 'Refunded'];
export const ADJUSTMENT_TYPES = ['Stock In', 'Stock Out', 'Adjustment'];

export {
  CATEGORIES,
  ORDER_STATUSES,
  STOCK_STATUSES,
  PRODUCT_STATUSES,
  CUSTOMER_STATUSES,
};
