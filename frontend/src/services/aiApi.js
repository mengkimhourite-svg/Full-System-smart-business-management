// AI decision-support service (Phase 18). Exposes a stable contract that is
// backed by heuristic mocks today and a real AI service later.
//   GET  /v1/ai/sales-forecast       -> { labels, actual, forecast, insight }
//   GET  /v1/ai/inventory-forecast   -> { items, insight }
//   GET  /v1/ai/customer-analysis    -> { customers, insight }
//   GET  /v1/ai/recommendations      -> string[]
//   POST /v1/ai/chat                 -> { reply, history }
import { config } from '../config.js';
import { apiRequest } from './http.js';
import * as mock from './mockBackend.js';

export const getSalesForecast = (params) =>
  config.useMock ? mock.getSalesForecast(params) : apiRequest('/v1/ai/sales-forecast', { params });

export const getSalesForecastFull = (params) =>
  config.useMock ? mock.getSalesForecast(params) : apiRequest('/v1/ai/sales-forecast-full', { params });

export const getSalesPrediction = (params) =>
  config.useMock ? mock.getSalesPrediction(params) : apiRequest('/v1/ai/sales-prediction', { params });

export const getInventoryForecast = (params) =>
  config.useMock ? mock.getInventoryForecast(params) : apiRequest('/v1/ai/inventory-forecast', { params });

export const getInventoryForecastFull = (params) =>
  config.useMock ? mock.getInventoryForecast(params) : apiRequest('/v1/ai/inventory-forecast-full', { params });

export const getInventoryPrediction = (params) =>
  config.useMock ? mock.getInventoryForecast(params) : apiRequest('/v1/ai/inventory-prediction', { params });

export const getCustomerAnalysis = (params) =>
  config.useMock ? mock.getCustomerAnalysis(params) : apiRequest('/v1/ai/customer-analysis', { params });

export const getRecommendations = () =>
  config.useMock ? mock.getRecommendations() : apiRequest('/v1/ai/recommendations');

export const getAIInsights = (params) =>
  config.useMock ? mock.getAIInsights(params) : apiRequest('/v1/ai/insights', { params });

export const chat = (message, history = []) =>
  config.useMock
    ? mock.chat(message, history)
    : apiRequest('/v1/ai/chat', { method: 'POST', body: { message, history } });
