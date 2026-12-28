import axios from "axios";

// Dev: backend 4000-portda. Production'da server frontend'ni o'zi tarqatadi, shuning uchun VITE_API_URL="" (bir xil manzil)
export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
export const api = axios.create({ baseURL: `${API_URL}/api` });

// Har bir so'rovga tokenni qo'shadi
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Token tugagan, foydalanuvchi bloklangan yoki tizimdan chiqarilgan bo'lsa, har qanday sahifadan login'ga qaytaradi
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLogin = String(error.config?.url ?? "").includes("/login");
    if (error.response?.status === 401 && !isLogin) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (window.location.pathname !== "/login") window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);
