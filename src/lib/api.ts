// src/lib/api.ts
import axios from "axios";
import Cookies from "js-cookie";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    "Content-Type": "application/json",
    "Accept":       "application/json",
  },
});

// Automatically attach the auth token to every request
api.interceptors.request.use((config) => {
  const token = Cookies.get("infernox_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Automatically handle 401 — redirect to login (skip failed login attempts)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = String(error.config?.url ?? "");
    if (status === 401 && !url.includes("/auth/login")) {
      Cookies.remove("infernox_token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;