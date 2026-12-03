import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/users/');
    if (error.response?.status === 401 && !isAuthCall) {
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/users/register', data),
  login: (data) => api.post('/users/login', data),
  profile: () => api.get('/users/profile'),
};

export const ordersAPI = {
  list: (params) => api.get('/orders', { params }),
  create: (data) => api.post('/orders', data),
  get: (id) => api.get(`/orders/${id}`),
  accept: (id) => api.post(`/orders/${id}/accept`),
  updateStatus: (id, status) => api.put(`/orders/${id}/status`, { status }),
};

export const driversAPI = {
  available: (params) => api.get('/drivers/available', { params }),
  registerVehicle: (data) => api.post('/drivers/vehicle/register', data),
  getVehicles: () => api.get('/drivers/vehicles'),
  updateLocation: (id, latitude, longitude) => api.put(`/drivers/vehicle/${id}/location`, { latitude, longitude }),
  getOrders: () => api.get('/drivers/orders'),
};

export const documentsAPI = {
  // formData must contain document_type and a "document" file
  upload: (formData) => api.post('/documents/upload', formData),
  list: () => api.get('/documents'),
  byType: (type) => api.get(`/documents/${type}`),
  updateVehicle: (id, data) => api.put(`/documents/vehicle/${id}`, data),
};

export const paymentsAPI = {
  create: (data) => api.post('/payments', data),
  forOrder: (orderId) => api.get(`/payments/order/${orderId}`),
  complete: (paymentId, transactionId) => api.put(`/payments/${paymentId}/complete`, { transaction_id: transactionId }),
};

export const errorMessage = (error, fallback) => error?.response?.data?.error || fallback;

export const VEHICLE_LABELS = { nissan: 'نیسان', truck: 'کامیون', semi_truck: 'نیمه‌تریلی' };
export const STATUS_LABELS = {
  pending: 'در انتظار راننده',
  accepted: 'پذیرفته شده',
  in_transit: 'در مسیر',
  delivered: 'تحویل شده',
  cancelled: 'لغو شده',
};

export default api;
