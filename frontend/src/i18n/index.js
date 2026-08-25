import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enCommon from './locales/en/common.js';
import enValidation from './locales/en/validation.js';
import enNav from './locales/en/nav.js';
import enAuth from './locales/en/auth.js';
import enDashboard from './locales/en/dashboard.js';
import enSales from './locales/en/sales.js';
import enOrders from './locales/en/orders.js';
import enProducts from './locales/en/products.js';
import enInventory from './locales/en/inventory.js';
import enCustomers from './locales/en/customers.js';
import enSuppliers from './locales/en/suppliers.js';
import enPurchases from './locales/en/purchases.js';
import enExpenses from './locales/en/expenses.js';
import enReports from './locales/en/reports.js';
import enAi from './locales/en/ai.js';
import enSettings from './locales/en/settings.js';
import enProfile from './locales/en/profile.js';
import enManager from './locales/en/manager.js';
import enStaff from './locales/en/staff.js';
import enStore from './locales/en/store.js';
import enComponents from './locales/en/components.js';
import enUsers from './locales/en/users.js';
import enRoles from './locales/en/roles.js';
import enBranches from './locales/en/branches.js';
import enBrands from './locales/en/brands.js';
import enCategories from './locales/en/categories.js';

import kmCommon from './locales/km/common.js';
import kmValidation from './locales/km/validation.js';
import kmNav from './locales/km/nav.js';
import kmAuth from './locales/km/auth.js';
import kmDashboard from './locales/km/dashboard.js';
import kmSales from './locales/km/sales.js';
import kmOrders from './locales/km/orders.js';
import kmProducts from './locales/km/products.js';
import kmInventory from './locales/km/inventory.js';
import kmCustomers from './locales/km/customers.js';
import kmSuppliers from './locales/km/suppliers.js';
import kmPurchases from './locales/km/purchases.js';
import kmExpenses from './locales/km/expenses.js';
import kmReports from './locales/km/reports.js';
import kmAi from './locales/km/ai.js';
import kmSettings from './locales/km/settings.js';
import kmProfile from './locales/km/profile.js';
import kmManager from './locales/km/manager.js';
import kmStaff from './locales/km/staff.js';
import kmStore from './locales/km/store.js';
import kmComponents from './locales/km/components.js';
import kmUsers from './locales/km/users.js';
import kmRoles from './locales/km/roles.js';
import kmBranches from './locales/km/branches.js';
import kmBrands from './locales/km/brands.js';
import kmCategories from './locales/km/categories.js';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'km', label: 'Khmer', native: 'ខ្មែរ' },
];

export const DEFAULT_LANGUAGE = 'en';
export const LANGUAGE_STORAGE_KEY = 'sbs_language';

const en = {
  common: enCommon,
  validation: enValidation,
  nav: enNav,
  auth: enAuth,
  dashboard: enDashboard,
  sales: enSales,
  orders: enOrders,
  products: enProducts,
  inventory: enInventory,
  customers: enCustomers,
  suppliers: enSuppliers,
  purchases: enPurchases,
  expenses: enExpenses,
  reports: enReports,
  ai: enAi,
  settings: enSettings,
  profile: enProfile,
  manager: enManager,
  staff: enStaff,
  store: enStore,
  components: enComponents,
  users: enUsers,
  roles: enRoles,
  branches: enBranches,
  brands: enBrands,
  categories: enCategories,
};

const km = {
  common: kmCommon,
  validation: kmValidation,
  nav: kmNav,
  auth: kmAuth,
  dashboard: kmDashboard,
  sales: kmSales,
  orders: kmOrders,
  products: kmProducts,
  inventory: kmInventory,
  customers: kmCustomers,
  suppliers: kmSuppliers,
  purchases: kmPurchases,
  expenses: kmExpenses,
  reports: kmReports,
  ai: kmAi,
  settings: kmSettings,
  profile: kmProfile,
  manager: kmManager,
  staff: kmStaff,
  store: kmStore,
  components: kmComponents,
  users: kmUsers,
  roles: kmRoles,
  branches: kmBranches,
  brands: kmBrands,
  categories: kmCategories,
};

function readStoredLanguage() {
  try {
    const v = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (v === 'en' || v === 'km') return v;
    // Migrate from the legacy Card Color Manager key.
    const legacy = localStorage.getItem('sbs_language_v1');
    if (legacy === 'en' || legacy === 'km') return legacy;
  } catch {
    /* ignore */
  }
  return DEFAULT_LANGUAGE;
}

function applyDocumentLanguage(lng) {
  try {
    document.documentElement.lang = lng;
    document.documentElement.setAttribute('data-lang', lng);
  } catch {
    /* ignore */
  }
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    km: { translation: km },
  },
  lng: readStoredLanguage(),
  fallbackLng: 'en',
  supportedLngs: ['en', 'km'],
  nonExplicitSupportedLngs: true,
  interpolation: { escapeValue: false },
  returnNull: false,
  parseMissingKeyHandler: (key) => {
    if (import.meta.env && import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.warn('[i18n] Missing translation key:', key);
    }
    return key;
  },
});

// Persist + reflect the active language everywhere.
i18n.on('languageChanged', (lng) => {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
  } catch {
    /* ignore */
  }
  applyDocumentLanguage(lng);
});

applyDocumentLanguage(i18n.language);

export default i18n;
