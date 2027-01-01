import axios from "axios";
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  timeout: 10000,
  withCredentials: true,
});
api.interceptors.request.use((config) => {
  if (["post", "put", "patch", "delete"].includes(config.method ?? "")) {
    config.headers.set("X-WorkPulse-Request", "1");
    config.headers.setContentType("application/json");
  }
  return config;
});
export class ApiError extends Error {
  constructor(
    public status: number,
    public code?: string,
    login = false,
    current = false,
  ) {
    super(
      status === 401
        ? login
          ? "Incorrect email or password."
          : "Your session has expired. Please sign in again."
        : status === 429
          ? login
            ? "Too many sign-in attempts. Please try again later."
            : "Too many attempts. Please try again later."
          : status === 400
            ? current
              ? "Current password is incorrect."
              : "Please check the information you entered."
            : status === 403
              ? "This request was not permitted."
              : status === 409
                ? "Your session changed. Please sign in again."
                : !status || status === 503
                  ? "We couldn't connect to the server. Please try again."
                  : "Something went wrong. Please try again.",
    );
  }
}
export function errorText(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
}
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isCancel(error)) return Promise.reject(error);
    if (!axios.isAxiosError(error)) return Promise.reject(new ApiError(500));
    return Promise.reject(
      new ApiError(
        error.response?.status ?? 0,
        error.response?.data?.code,
        error.config?.url === "/auth/login",
        error.response?.data?.message === "Current password is incorrect",
      ),
    );
  },
);
