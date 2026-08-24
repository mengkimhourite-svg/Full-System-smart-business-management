// Settings service.
//   GET  /v1/settings          -> list (key/value map)
//   PUT  /v1/settings/{key}    -> update a single setting
//
// The mock branch is self-contained (no changes to mockBackend.js).
import { config } from '../config.js';
import { apiRequest } from './http.js';

const delay = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));

const seedSettings = [
  { key: 'business_name', label: 'Business Name', value: 'Smart Business Co.', group: 'general' },
  { key: 'currency', label: 'Currency', value: 'USD', group: 'general' },
  { key: 'timezone', label: 'Timezone', value: 'UTC', group: 'general' },
  { key: 'low_stock_threshold', label: 'Low Stock Threshold', value: '20', group: 'inventory' },
  { key: 'tax_rate', label: 'Tax Rate (%)', value: '10', group: 'sales' },
  { key: 'contact_email', label: 'Contact Email', value: 'admin@smartbiz.test', group: 'general' },
];

let settings = structuredClone(seedSettings);

async function getSettingsMock() {
  return delay(settings);
}

async function updateSettingMock(key, payload) {
  settings = settings.map((s) =>
    s.key === key ? { ...s, value: payload.value !== undefined ? payload.value : s.value } : s
  );
  return delay(settings.find((s) => s.key === key));
}

export const getSettings = () => (config.useMock ? getSettingsMock() : apiRequest('/v1/settings'));

export const updateSetting = (key, payload) =>
  config.useMock
    ? updateSettingMock(key, payload)
    : apiRequest(`/v1/settings/${key}`, { method: 'PUT', body: payload });

export const SETTING_TYPES = {
  low_stock_threshold: 'number',
  tax_rate: 'number',
  business_name: 'text',
  currency: 'text',
  timezone: 'text',
  contact_email: 'email',
};
