import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_URL, timeout: 15000 });

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/users/');
    if (error.response?.status === 401 && !isAuthCall && onUnauthorized) onUnauthorized();
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/users/register', data),
  login: (data) => api.post('/users/login', data),
};

export const ordersAPI = {
  list: () => api.get('/orders'),
  create: (data) => api.post('/orders', data),
  accept: (id) => api.post(`/orders/${id}/accept`),
  updateStatus: (id, status) => api.put(`/orders/${id}/status`, { status }),
};

export const errorMessage = (error, fallback) =>
  error?.response?.data?.error || (error?.response ? fallback : 'ارتباط با سرور برقرار نشد');

export const VEHICLE_LABELS = { nissan: 'نیسان', truck: 'کامیون', semi_truck: 'نیمه‌تریلی' };
export const STATUS_LABELS = {
  pending: 'در انتظار راننده',
  accepted: 'پذیرفته شده',
  in_transit: 'در مسیر',
  delivered: 'تحویل شده',
  cancelled: 'لغو شده',
};

export default api;
