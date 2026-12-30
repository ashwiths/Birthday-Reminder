import api from "./api.js";

export const TOKEN_KEY = "br_auth_token";
export const USER_KEY = "br_auth_user";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function signupRequest({ username, email, password }) {
  const { data } = await api.post("/api/auth/signup", {
    username,
    email,
    password,
  });
  return data;
}

export async function loginRequest({ identifier, password }) {
  const { data } = await api.post("/api/auth/login", {
    identifier,
    password,
  });
  return data;
}

export async function googleLogin(credential) {
  const { data } = await api.post("/api/auth/google", { credential });
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get("/api/auth/me");
  return data.user;
}
