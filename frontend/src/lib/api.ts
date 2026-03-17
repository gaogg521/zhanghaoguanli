import axios from 'axios';

// 开发环境：用空 baseURL，请求发到当前域名(3000)，由 Vite 代理到 8000，避免跨域/405
// 生产或显式配置：使用完整后端地址
const raw = import.meta.env.VITE_API_BASE;
const fromEnv = typeof raw === 'string' ? raw.trim() : '';
const isDev = import.meta.env.DEV;
export const API_BASE =
  fromEnv && (fromEnv.startsWith('http://') || fromEnv.startsWith('https://'))
    ? fromEnv
    : isDev
      ? ''
      : 'http://127.0.0.1:8000';

export const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 统一把后端错误信息带到 response，方便页面显示
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const data = err.response?.data;
    const status = err.response?.status;
    let msg: string;
    if (data && typeof data === 'object' && typeof (data as { detail?: unknown }).detail === 'string') {
      msg = (data as { detail: string }).detail;
    } else if (data && typeof data === 'object' && (data as { detail?: unknown }).detail != null) {
      const d = (data as { detail: unknown }).detail;
      msg = Array.isArray(d) ? (d as { msg?: string }[]).map((m) => m?.msg ?? JSON.stringify(m)).join(', ') : JSON.stringify(d);
    } else if (data && typeof data === 'object' && typeof (data as { message?: string }).message === 'string') {
      msg = (data as { message: string }).message;
    } else if (typeof data?.detail === 'string') {
      msg = data.detail;
    } else {
      msg = status === 500 ? (typeof data?.detail === 'string' ? data.detail : (data ? JSON.stringify(data).slice(0, 200) : err.message ?? '服务器错误')) : (err.message ?? '请求失败');
    }
    (err as { apiMessage?: string }).apiMessage = msg;
    (err as { apiStatus?: number }).apiStatus = status;
    return Promise.reject(err);
  }
);
