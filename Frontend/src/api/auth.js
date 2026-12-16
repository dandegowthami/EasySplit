import api from "./axios";

export const registerUser = (name, email, password) =>
  api.post("/auth/register", { name, email, password });

export const loginUser = (email, password) =>
  api.post("/auth/login", { email, password });

export const logoutUser = () =>
  api.post("/auth/logout");

export const refreshToken = () =>
  api.post("/auth/refresh");

export const getCurrentUser = () =>
  api.get("/auth/me");
