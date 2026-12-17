import axios from 'axios';

const DEFAULT_API_URL = import.meta.env.PROD
  ? 'https://autoz-payments-web-app.onrender.com/api'
  : 'http://localhost:5000/api';

const API_BASE_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorizedCallback = fn;
}

export function getStoredToken() {
  return localStorage.getItem('autoz_token') || sessionStorage.getItem('autoz_token');
}

export function storeAuthToken(token, rememberMe = true) {
  localStorage.removeItem('autoz_token');
  sessionStorage.removeItem('autoz_token');
  if (!token) return;
  if (rememberMe) {
    localStorage.setItem('autoz_token', token);
  } else {
    sessionStorage.setItem('autoz_token', token);
  }
}

export function clearAuthToken() {
  localStorage.removeItem('autoz_token');
  sessionStorage.removeItem('autoz_token');
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (
      status === 401 &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/register') &&
      onUnauthorizedCallback
    ) {
      onUnauthorizedCallback();
    }
    return Promise.reject(error);
  }
);

/**
 * Downloads a file (PDF / Excel / JSON backup) via authenticated Axios request.
 */
export async function downloadAuthenticatedFile(endpoint, params = {}, fallbackFilename = 'download') {
  const response = await api.get(endpoint, {
    params,
    responseType: 'blob',
  });

  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export default api;
