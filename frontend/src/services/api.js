import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("astitva_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = error?.config?.url || "";
    const isPublicOptional =
      reqUrl.startsWith("/api/saathi/analyze") ||
      reqUrl.startsWith("/api/saathi/chat") ||
      reqUrl.startsWith("/api/saathi/draft") ||
      reqUrl.startsWith("/api/saathi/translate-plan") ||
      reqUrl.startsWith("/api/help") ||
      reqUrl.startsWith("/api/translation") ||
      reqUrl.startsWith("/api/audio") ||
      reqUrl.startsWith("/api/explore") ||
      reqUrl.startsWith("/api/community");
    if (error.response && error.response.status === 401 && !isPublicOptional) {
      localStorage.removeItem("astitva_token");
      localStorage.removeItem("astitva_user");
      if (!window.location.pathname.startsWith("/login") && !window.location.pathname.startsWith("/sos")) {
        window.location.href = "/login?expired=1";
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (error?.response?.data?.detail) {
    const detail = error.response.data.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return detail.map((d) => d.msg || JSON.stringify(d)).join(", ");
  }
  return fallback;
}

// The backend returns locally-stored media (e.g. profile photos) as a
// relative path like "/static/uploads/xxx.jpg". The browser must resolve
// that against the API's origin, not the frontend's own origin - otherwise
// <img> requests it from the wrong server and shows a broken image icon.
export function resolveMediaUrl(url) {
  if (!url) return url;
  if (/^https?:\/\//i.test(url) || url.startsWith("blob:") || url.startsWith("data:")) return url;
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default api;