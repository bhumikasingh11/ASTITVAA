import api from "./api";

export const registerUser = (payload) => api.post("/api/auth/register", payload).then((r) => r.data);
export const loginUser = (payload) => api.post("/api/auth/login", payload).then((r) => r.data);
export const fetchMe = () => api.get("/api/auth/me").then((r) => r.data);
export const deleteAccount = () => api.delete("/api/auth/account").then((r) => r.data);
