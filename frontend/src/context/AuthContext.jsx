import { createContext, useContext, useEffect, useState } from "react";
import {
  clearSession,
  fetchCurrentUser,
  getStoredToken,
  getStoredUser,
  googleLogin,
  loginRequest,
  saveSession,
  signupRequest,
} from "../services/authService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [initializing, setInitializing] = useState(Boolean(getStoredToken()));

  const persistAuth = (data) => {
    saveSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  useEffect(() => {
    let active = true;
    const savedToken = getStoredToken();
    if (!savedToken) {
      setInitializing(false);
      return;
    }

    fetchCurrentUser()
      .then((freshUser) => {
        if (!active) return;
        saveSession(savedToken, freshUser);
        setToken(savedToken);
        setUser(freshUser);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.response?.status === 401) {
          clearSession();
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (credentials) => {
    const data = await loginRequest(credentials);
    return persistAuth(data);
  };

  const signup = async (details) => {
    const data = await signupRequest(details);
    return persistAuth(data);
  };

  const loginWithGoogle = async (credential) => {
    const data = await googleLogin(credential);
    return persistAuth(data);
  };

  const logout = () => {
    clearSession();
    setToken(null);
    setUser(null);
  };

  const updateUser = (nextUser) => {
    if (!nextUser) return;
    const activeToken = token || getStoredToken();
    if (activeToken) {
      saveSession(activeToken, nextUser);
    }
    setUser(nextUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        initializing,
        login,
        signup,
        loginWithGoogle,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }
  return ctx;
}
