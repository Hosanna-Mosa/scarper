import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ||   'http://localhost:5000/api',
  timeout: 0,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request Interceptor to automatically attach JWT token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

// Response Interceptor to intercept global errors (e.g. 401 logouts)
apiClient.interceptors.response.use(
  (response) => response.data,
  (error: AxiosError) => {
    const isTestConnection = error.config?.url?.includes('test-connection');
    if (error.response?.status === 401 && !isTestConnection) {
      localStorage.removeItem('token');
      // If we are not already on the login page, redirect
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    
    const backendMessage = (error.response?.data as any)?.message;
    const axiosMessage = error.message;
    const statusCode = error.response?.status;
    const url = error.config?.url;

    let exactMessage = backendMessage;

    if (!exactMessage) {
      if (axiosMessage) {
        exactMessage = `${axiosMessage}${statusCode ? ` (HTTP ${statusCode})` : ''}${url ? ` [${url}]` : ''}`;
      } else {
        exactMessage = `Network request failed${statusCode ? ` (HTTP ${statusCode})` : ''}`;
      }
    }

    const lowerMsg = (exactMessage || '').toLowerCase();
    if (lowerMsg.includes('limit') || lowerMsg.includes('exceeded') || lowerMsg.includes('quota') || lowerMsg.includes('api key')) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('scraper_api_limit_exceeded'));
      }
    }

    const standardError = {
      message: exactMessage,
      status: statusCode || 500,
      errors: (error.response?.data as any)?.errors || []
    };
    return Promise.reject(standardError);
  }
);

export default apiClient;
