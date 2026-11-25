import type { AxiosRequestConfig } from "axios";

import api from "./api.service";

import type {
  ApiResponse,
  Login,
  Register,
  GoogleAuth,
  User,
} from "../types/api.types";

export const authEndpoints = {
  healthCheck: () => api.get(`/health`),

  googleAuth: (body: GoogleAuth, config?: AxiosRequestConfig) =>
    api.post<ApiResponse<User>>(`/auth/google`, body, config),

  register: (body: Register) => api.post("/auth/register", body),

  login: (body: Login, config?: AxiosRequestConfig) =>
    api.post<ApiResponse<User>>("/auth/login", body, config),

  logout: () => api.post("/auth/logout"),

  refreshSession: (config?: AxiosRequestConfig) =>
    api.post<ApiResponse<User>>("/auth/refresh-session", {}, config),
};
