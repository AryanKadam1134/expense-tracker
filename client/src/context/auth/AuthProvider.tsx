import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { v4 as uuidv4 } from "uuid";

import { authEndpoints } from "../../services/auth.service";

import useApi from "../../hooks/useApi";

import { AuthContext } from "./useAuth";
import { useNotify } from "../notification";

import type { GoogleAuth, Login, User } from "../../types/api.types";

export function AuthProvider({ children }: { children: ReactNode }) {
  const { notify } = useNotify();

  const { callApi } = useApi({
    authenticating: true,
    logout: false,
    checking: true,
  });

  const [isServerRunning, setIsServerRunning] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const authenticated =
      localStorage.getItem("isAuthenticated") === "true" ? true : false;

    return authenticated;
  });

  const [user, setUser] = useState<User | null>(null);

  const [deviceId] = useState(() => {
    let storedDeviceId = localStorage.getItem("deviceId");

    if (!storedDeviceId) {
      storedDeviceId = uuidv4();
      localStorage.setItem("deviceId", storedDeviceId);
    }

    return storedDeviceId;
  });

  const config = useMemo(() => {
    return {
      headers: {
        "x-device-id": deviceId,
      },
    };
  }, [deviceId]);

  const updateSession = useCallback((user: User | null, authFlag: boolean) => {
    setUser(user);
    setIsAuthenticated(authFlag);
    localStorage.setItem("isAuthenticated", authFlag.toString());
  }, []);

  const googleAuth = (body: GoogleAuth) => {
    callApi("authenticating", () => authEndpoints.googleAuth(body, config), {
      onSuccess: (res) => {
        updateSession(res?.data, true);
      },
    });
  };

  const login = async (payload: Login) => {
    return await callApi(
      "authenticating",
      () => authEndpoints.login(payload, config),
      {
        onSuccess: (res) => {
          updateSession(res?.data, true);
        },
        onError: (error) => {
          const errorMessage =
            error instanceof Error ? error?.message : "Login failed!";
          notify.error(errorMessage);
        },
      },
    );
  };

  const logout = () => {
    callApi("logout", () => authEndpoints.logout(), {
      onSuccess: () => {
        updateSession(null, false);
      },
    });
  };

  const clearSession = useCallback(() => {
    updateSession(null, false);
  }, [updateSession]);

  const restoreSession = useCallback(() => {
    callApi("authenticating", () => authEndpoints.refreshSession(config), {
      onSuccess: (res) => {
        updateSession(res?.data, true);
      },
      onError: () => {
        updateSession(null, false);
      },
    });
  }, [callApi, config, updateSession]);

  const checkHealth = useCallback(() => {
    callApi("checking", authEndpoints.healthCheck, {
      onSuccess: () => {
        setIsServerRunning(true);
        restoreSession();
      },
      onError: () => {
        updateSession(null, false);
      },
    });
  }, [updateSession, restoreSession, callApi]);

  useEffect(() => {
    if (isServerRunning) return;

    checkHealth();

    const interval = setInterval(() => {
      checkHealth();
    }, 15000);

    return () => clearInterval(interval);
  }, [isServerRunning, checkHealth]);

  const value = {
    isAuthenticated,
    isServerRunning,
    user,
    googleAuth,
    login,
    setUser,
    deviceId,
    clearSession,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
