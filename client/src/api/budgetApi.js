import api from './axios';

export const getBudgets = () => api.get('/budgets').then(response => response.data);
export const getBudgetProgress = (year, month) => api.get('/analytics/budgets', { params: { year, month } }).then(response => response.data);
export const createBudget = data => api.post('/budgets', data).then(response => response.data);
export const updateBudget = (id, data) => api.put(`/budgets/${id}`, data).then(response => response.data);
export const deleteBudget = id => api.delete(`/budgets/${id}`).then(response => response.data);
