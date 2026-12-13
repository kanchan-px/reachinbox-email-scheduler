import axios from "axios";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({ baseURL: API_URL, withCredentials: true });

export const errorMessage = (error: unknown) =>
  axios.isAxiosError(error)
    ? (error.response?.data?.message ?? "Could not reach the server")
    : "Something went wrong";

export default api;
