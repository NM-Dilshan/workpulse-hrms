import axios from "axios";
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  timeout: 6000,
  withCredentials: true,
});
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isCancel(error)) return Promise.reject(error);
    const message = axios.isAxiosError(error)
      ? error.response?.data?.message
      : undefined;
    return Promise.reject(
      new Error(typeof message === "string" ? message : "Server unavailable"),
    );
  },
);
