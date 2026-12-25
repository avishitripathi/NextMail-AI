import axios from 'axios';

// Defaults to "/api" on the same origin (Vite proxy locally, Vercel rewrite in production).
const api = axios.create({
    baseURL: (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, ''),
    withCredentials: true, // send the HTTP-only session cookie
    timeout: 90000, // a sleeping free Render instance can be slow to wake
});

export const SESSION_EXPIRED_EVENT = 'auth:session-expired';

// If any request says the session is no longer valid, tell the app to log out.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/')) {
            window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        }
        return Promise.reject(error);
    }
);

export const errorMessage = (error, fallback) => error.response?.data?.message || fallback;

export default api;
