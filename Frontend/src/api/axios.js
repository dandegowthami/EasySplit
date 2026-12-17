import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5001/api",
  withCredentials: true,
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const response = error.response;

    const isAuthRoute = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"]
      .some((path) => config?.url?.includes(path));

    if (response?.status === 401 && config && !config._retry && !isAuthRoute) {
      config._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = api.post("/auth/refresh").finally(() => {
            refreshPromise = null;
          });
        }
        await refreshPromise;
        return api(config);
      } catch (refreshError) {
        if (refreshError.response?.status === 409) return api(config);
        if ([401, 403].includes(refreshError.response?.status)) {
          window.dispatchEvent(new Event("auth:expired"));
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
