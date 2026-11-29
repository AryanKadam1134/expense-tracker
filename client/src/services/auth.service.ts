import type { AxiosRequestConfig } from "axios";

import api from "./api.service";

import type {
  ApiResponse,
  Login,
  Register,
  GoogleAuth,
  User,
  UserSession,
  ForgotPassword,
  ChangePasswordPayload,
  RemoveSessionPayload,
  VerifyOTP,
  ResetPasswordPayload,
} from "../types/api.types";

export const authEndpoints = {
  healthCheck: () => api.get(`/health`),

  googleAuth: (body: GoogleAuth, config?: AxiosRequestConfig) =>
    api.post<ApiResponse<User>>(`/auth/google`, body, config),

  register: (body: Register) => api.post("/auth/register", body),

  login: (body: Login, config?: AxiosRequestConfig) =>
    api.post<ApiResponse<User>>("/auth/login", body, config),

  logout: () => api.post("/auth/logout"),

  checkPassword: () => api.get<ApiResponse<boolean>>("/auth/check-password"),

  getUserSessions: () => api.get<ApiResponse<UserSession[]>>("/auth/sessions"),

  removeSession: (body: RemoveSessionPayload) =>
    api.post<ApiResponse<{ isCurrentSession: boolean }>>(
      "/auth/remove-session",
      body,
    ),

  changePassword: (body: ChangePasswordPayload) =>
    api.patch<ApiResponse<null>>("/auth/password", body),

  refreshSession: (config?: AxiosRequestConfig) =>
    api.post<ApiResponse<User>>("/auth/refresh-session", {}, config),

  forgotPassword: (body: ForgotPassword) =>
    api.post<ApiResponse<null>>(`/auth/forgot-password`, body),

  verifyOTP: (body: VerifyOTP) =>
    api.post<ApiResponse<null>>(`/auth/verify-otp`, body),

  resetPassword: (body: ResetPasswordPayload) =>
    api.patch<ApiResponse<null>>(`/auth/reset-password`, body),
};
