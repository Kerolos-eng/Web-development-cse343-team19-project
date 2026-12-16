import api from "./axios";

export async function login(credentials) {
  return (await api.post("/auth/login", credentials, { skipAuth: true })).data;
}

export async function register(details) {
  return (await api.post("/auth/register", details, { skipAuth: true })).data;
}

export async function getCurrentUser() {
  return (await api.get("/auth/me")).data.user;
}
