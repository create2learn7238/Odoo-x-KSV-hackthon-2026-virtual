import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  timeout: 15000, // 15 second timeout
});

// Request interceptor — attach token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('vb_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Track if we already showed a 401 redirect toast
let isRedirecting = false;

// Response interceptor — handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || 'An unexpected error occurred';

    if (status === 401 && !isRedirecting) {
      isRedirecting = true;
      localStorage.removeItem('vb_token');
      toast.error('Session expired. Please login again.');
      setTimeout(() => {
        window.location.href = '/login';
        isRedirecting = false;
      }, 1500);
    } else if (status === 403) {
      toast.error('You do not have permission to perform this action.');
    } else if (status === 409) {
      // Let individual pages handle conflict errors
    } else if (status === 404) {
      // Let individual pages handle not found
    } else if (status >= 500) {
      toast.error('Server error. Please try again later.');
    } else if (status && status !== 400) {
      // Show error for unexpected statuses, skip 400 (handled by forms)
      toast.error(message);
    }

    return Promise.reject(error);
  }
);

export default api;
