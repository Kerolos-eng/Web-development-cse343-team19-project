import axios from "axios";
import { expireSession, getToken } from "./session";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = getToken();
  const apiOrigin = new URL(api.defaults.baseURL, window.location.href).origin;
  const requestOrigin = new URL(api.getUri(config), window.location.href)
    .origin;

  if (
    !config.skipAuth &&
    token &&
    requestOrigin === apiOrigin &&
    !config.headers.has("Authorization")
  ) {
    config.headers.set("Authorization", `Bearer ${token}`);
    config.sessionToken = token;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401)
      expireSession(error.config?.sessionToken);
    return Promise.reject(error);
  }
);

export default api;
