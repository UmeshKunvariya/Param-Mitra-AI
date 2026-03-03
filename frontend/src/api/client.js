import axios from 'axios';

// In development, Vite proxy handles /api → localhost:8000
// In production, set VITE_API_URL to your backend URL (e.g. https://your-backend.onrender.com)
const API_URL = import.meta.env.VITE_API_URL || '';

const api = axios.create({
    baseURL: `${API_URL}/api`,
    headers: { 'Content-Type': 'application/json' },
});

// Add JWT token to all requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('pm_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle auth errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // Don't redirect for login/signup requests — 401 there means invalid credentials
        const url = error.config?.url || '';
        const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/signup');

        if (error.response?.status === 401 && !isAuthEndpoint) {
            localStorage.removeItem('pm_token');
            localStorage.removeItem('pm_user');
            // Don't do window.location.href — that causes a full page reload
            // and wipes React state. Let React Router handle the redirect.
        }
        return Promise.reject(error);
    }
);

export default api;
