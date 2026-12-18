import api from './axios';

export const getCurrentUser = () => api.get('/auth/me').then(response => response.data);
export const login = credentials => api.post('/auth/login', credentials).then(response => response.data);
export const register = details => api.post('/auth/register', details).then(response => response.data);
export const logout = () => api.post('/auth/logout').then(response => response.data);
export const requestPasswordReset = email => api.post('/auth/forgot-password', { email }).then(response => response.data);
export const resetPassword = details => api.post('/auth/reset-password', details).then(response => response.data);
export const updateProfile = details => api.patch('/auth/profile', details).then(response => response.data);
export const changePassword = details => api.post('/auth/change-password', details).then(response => response.data);
