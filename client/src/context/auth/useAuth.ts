import {
  createContext,
  useContext,
  type Dispatch,
  type SetStateAction,
} from "react";

import type {
  ApiResponse,
  GoogleAuth,
  Login,
  User,
} from "../../types/api.types";

export interface AuthContextType {
  isAuthenticated: boolean;
  isServerRunning: boolean;
  user: User | null;
  googleAuth: (body: GoogleAuth) => void;
  login: (payload: Login) => Promise<ApiResponse<User> | undefined>;
  setUser: Dispatch<SetStateAction<User | null>>;
  deviceId: string;
  clearSession: () => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
