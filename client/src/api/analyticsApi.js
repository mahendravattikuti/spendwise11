import api from './axios';

export const getOverview = (year, month) => api.get('/analytics/overview', { params: { year, month } }).then(response => response.data);
export const getMonthly = year => api.get('/analytics/monthly', { params: { year } }).then(response => response.data);
export const getCategories = (year, month) => api.get('/analytics/categories', { params: { year, month } }).then(response => response.data);
export const getInsights = (year, month) => api.get('/analytics/insights', { params: { year, month } }).then(response => response.data);
