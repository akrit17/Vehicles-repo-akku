import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// Auth
export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
};

// Parts
export const partsApi = {
  getAll: (params) => api.get('/parts', { params }),
  getById: (id) => api.get(`/parts/${id}`),
  getCategories: () => api.get('/parts/categories'),
  create: (data) => api.post('/parts', data),
  update: (id, data) => api.put(`/parts/${id}`, data),
  delete: (id) => api.delete(`/parts/${id}`),
};

// Vendors
export const vendorsApi = {
  getAll: (params) => api.get('/vendors', { params }),
  getById: (id) => api.get(`/vendors/${id}`),
  create: (data) => api.post('/vendors', data),
  update: (id, data) => api.put(`/vendors/${id}`, data),
  delete: (id) => api.delete(`/vendors/${id}`),
};

// Staff
export const staffApi = {
  getAll: () => api.get('/staff'),
  register: (data) => api.post('/staff', data),
  update: (id, data) => api.put(`/staff/${id}`, data),
  delete: (id) => api.delete(`/staff/${id}`),
};

// Customers
export const customersApi = {
  getAll: (params) => api.get('/customers', { params }),
  getById: (id) => api.get(`/customers/${id}`),
  getHistory: (id) => api.get(`/customers/${id}/history`),
  register: (data) => api.post('/customers', data),
  update: (id, data) => api.put(`/customers/${id}`, data),
  getTopSpenders: (top) => api.get('/customers/reports/top-spenders', { params: { top } }),
  getRegulars: (minOrders) => api.get('/customers/reports/regulars', { params: { minOrders } }),
  getPendingCredits: () => api.get('/customers/reports/pending-credits'),
};

// Vehicles
export const vehiclesApi = {
  getAll: (customerId) => api.get(`/customers/${customerId}/vehicles`),
  add: (customerId, data) => api.post(`/customers/${customerId}/vehicles`, data),
  update: (customerId, vehicleId, data) => api.put(`/customers/${customerId}/vehicles/${vehicleId}`, data),
  delete: (customerId, vehicleId) => api.delete(`/customers/${customerId}/vehicles/${vehicleId}`),
};

// Sales
export const salesApi = {
  getAll: (params) => api.get('/sales', { params }),
  getById: (id) => api.get(`/sales/${id}`),
  create: (data) => api.post('/sales', data),
  sendEmail: (id) => api.post(`/sales/${id}/email`),
  markPaid: (id) => api.patch(`/sales/${id}/mark-paid`),
};

// Purchases
export const purchasesApi = {
  getAll: (params) => api.get('/purchases', { params }),
  getById: (id) => api.get(`/purchases/${id}`),
  create: (data) => api.post('/purchases', data),
};

// Reports
export const reportsApi = {
  financial: (params) => api.get('/reports/financial', { params }),
  inventory: () => api.get('/reports/inventory'),
};

// Appointments
export const appointmentsApi = {
  getAll: (params) => api.get('/appointments', { params }),
  create: (data) => api.post('/appointments', data),
  update: (id, data) => api.put(`/appointments/${id}`, data),
  delete: (id) => api.delete(`/appointments/${id}`),
};

// Part Requests
export const partRequestsApi = {
  getAll: () => api.get('/part-requests'),
  create: (data) => api.post('/part-requests', data),
  updateStatus: (id, data) => api.put(`/part-requests/${id}/status`, data),
};

// Reviews
export const reviewsApi = {
  getAll: () => api.get('/reviews'),
  create: (data) => api.post('/reviews', data),
  delete: (id) => api.delete(`/reviews/${id}`),
};
