import api from "./api.service";

import type {
  ApiResponse,
  DashboardData,
  DashboardParams,
} from "../types/api.types";

export const dashboardEndpoints = {
  getDashboard: (params: DashboardParams) =>
    api.get<ApiResponse<DashboardData>>("/dashboard", { params }),
};
