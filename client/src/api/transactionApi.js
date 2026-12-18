import api from './axios';

export const getTransactions = params => api.get('/transactions', { params }).then(response => response.data);
export const createTransaction = data => api.post('/transactions', data).then(response => response.data);
export const updateTransaction = (id, data) => api.put(`/transactions/${id}`, data).then(response => response.data);
export const deleteTransaction = id => api.delete(`/transactions/${id}`).then(response => response.data);
export const importTransactions = transactions => api.post('/transactions/import', { transactions }).then(response => response.data);
