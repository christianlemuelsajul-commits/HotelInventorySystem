import axios from "axios";
import { clearAuthUser, writeAuthUser } from "./authSession";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true
});
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true
});

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error?.response?.status;
    const isAuthEndpoint = originalRequest?.url?.includes("/auth/login")
      || originalRequest?.url?.includes("/auth/register")
      || originalRequest?.url?.includes("/auth/refresh")
      || originalRequest?.url?.includes("/auth/logout");

    if (status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      try {
        originalRequest._retry = true;
        const { data } = await refreshClient.post("/auth/refresh");
        writeAuthUser(JSON.stringify({ username: data.username, role: data.role }));
        return httpClient(originalRequest);
      } catch {
        clearAuthUser();
      }
    }

    if (status === 401) {
      clearAuthUser();
    }
    const message =
      error?.response?.data?.error ||
      error?.response?.data?.message ||
      error.message ||
      "Unexpected request error";
    return Promise.reject(new Error(message));
  }
);
