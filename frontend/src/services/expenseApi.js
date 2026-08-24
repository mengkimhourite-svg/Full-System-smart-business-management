// Expenses service. Mirrors the Laravel API contract:
//   GET    /v1/expenses          -> list (?search=&category=&from=&to=)
//   POST   /v1/expenses          -> create
//   GET    /v1/expenses/{id}     -> single
//   PUT    /v1/expenses/{id}     -> update
//   DELETE /v1/expenses/{id}     -> delete
//
// When config.useMock is true a self-contained in-file mock store is used
// (seeded with sample expenses) so the UI can run without the backend. This
// keeps the real API path identical; flipping VITE_USE_MOCK=false is the only
// change needed to point at Laravel.
import { config } from '../config.js';
import { apiRequest } from './http.js';

export const EXPENSE_CATEGORIES = ['rent', 'utilities', 'salary', 'marketing', 'other'];

const CATEGORY_VARIANT = {
  rent: 'info',
  utilities: 'warning',
  salary: 'primary',
  marketing: 'success',
  other: 'neutral',
};

export function expenseCategoryVariant(category) {
  return CATEGORY_VARIANT[category] || 'neutral';
}

function delay(value) {
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));
}

function clone(value) {
  return structuredClone(value);
}

// --- In-file mock store (seeded) --------------------------------------------
const seedExpenses = [
  {
    id: 1,
    title: 'Office rent — January',
    category: 'rent',
    amount: 1200,
    date: '2026-01-01',
    note: 'Monthly lease for the main office.',
    created_by: 'admin@sbs.local',
  },
  {
    id: 2,
    title: 'Electricity bill',
    category: 'utilities',
    amount: 185.4,
    date: '2026-01-12',
    note: 'January electricity usage.',
    created_by: 'admin@sbs.local',
  },
  {
    id: 3,
    title: 'Staff salaries',
    category: 'salary',
    amount: 4500,
    date: '2026-01-28',
    note: 'Monthly payroll for 4 employees.',
    created_by: 'admin@sbs.local',
  },
  {
    id: 4,
    title: 'Facebook ad campaign',
    category: 'marketing',
    amount: 320,
    date: '2026-02-05',
    note: 'Boosted posts for the new product line.',
    created_by: 'marketing@sbs.local',
  },
  {
    id: 5,
    title: 'Internet & phone',
    category: 'utilities',
    amount: 95.0,
    date: '2026-02-15',
    note: 'Business fibre + VoIP line.',
    created_by: 'admin@sbs.local',
  },
];

let expenses = clone(seedExpenses);
let nextId = seedExpenses.length + 1;

function matchesFilters(list, params = {}) {
  const { search, category, from, to } = params;
  return list.filter((e) => {
    if (search) {
      const haystack = [e.title, e.category, e.note]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(String(search).toLowerCase())) return false;
    }
    if (category && e.category !== category) return false;
    if (from && String(e.date) < String(from)) return false;
    if (to && String(e.date) > String(to)) return false;
    return true;
  });
}

// --- Mock implementations ----------------------------------------------------
async function mockGetExpenses(params) {
  return delay(matchesFilters(expenses, params));
}

async function mockCreateExpense(payload) {
  const newExpense = {
    id: nextId,
    title: payload.title,
    category: payload.category,
    amount: Number(payload.amount) || 0,
    date: payload.date,
    note: payload.note || '',
    created_by: payload.created_by || 'current_user',
  };
  nextId += 1;
  expenses = [newExpense, ...expenses];
  return delay(newExpense);
}

async function mockGetExpense(id) {
  return delay(expenses.find((e) => e.id === Number(id)) || null);
}

async function mockUpdateExpense(id, payload) {
  expenses = expenses.map((e) =>
    e.id === Number(id) ? { ...e, ...payload, id: Number(id) } : e
  );
  return delay(expenses.find((e) => e.id === Number(id)));
}

async function mockDeleteExpense(id) {
  expenses = expenses.filter((e) => e.id !== Number(id));
  return delay(true);
}

// --- Public API --------------------------------------------------------------
export const getExpenses = (params) =>
  config.useMock ? mockGetExpenses(params) : apiRequest('/v1/expenses', { params });

export const createExpense = (payload) =>
  config.useMock
    ? mockCreateExpense(payload)
    : apiRequest('/v1/expenses', { method: 'POST', body: payload });

export const getExpense = (id) =>
  config.useMock ? mockGetExpense(id) : apiRequest(`/v1/expenses/${id}`);

export const updateExpense = (id, payload) =>
  config.useMock
    ? mockUpdateExpense(id, payload)
    : apiRequest(`/v1/expenses/${id}`, { method: 'PUT', body: payload });

export const deleteExpense = (id) =>
  config.useMock ? mockDeleteExpense(id) : apiRequest(`/v1/expenses/${id}`, { method: 'DELETE' });
