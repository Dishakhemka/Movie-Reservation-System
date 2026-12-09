import { create } from "axios";
import * as SecureStore from "expo-secure-store";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

const apiClient = create({
    baseURL: API_BASE_URL,
    timeout: 10000,
    headers: {
        "Content-Type": "application/json"
    }
});
const refreshClient = create({ baseURL: API_BASE_URL, timeout: 10000, headers: { "Content-Type": "application/json" } });

apiClient.interceptors.request.use(async (config) => {
    const token = await SecureStore.getItemAsync("authToken");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

apiClient.interceptors.response.use((response) => response, async (error) => {
    const request = error.config;
    const isAuthEndpoint = typeof request?.url === "string" && /\/auth\/(login|register|refresh|logout)/.test(request.url);
    if (error.response?.status !== 401 || !request || request._retried || isAuthEndpoint) {
        return Promise.reject(error);
    }

    request._retried = true;
    const refreshToken = await SecureStore.getItemAsync("refreshToken");
    if (!refreshToken) return Promise.reject(error);

    try {
        const refreshed = await refreshClient.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
        await SecureStore.setItemAsync("authToken", refreshed.data.data.accessToken);
        await SecureStore.setItemAsync("refreshToken", refreshed.data.data.refreshToken);
        request.headers.Authorization = `Bearer ${refreshed.data.data.accessToken}`;
        return apiClient(request);
    } catch (refreshError) {
        await SecureStore.deleteItemAsync("authToken");
        await SecureStore.deleteItemAsync("refreshToken");
        return Promise.reject(refreshError);
    }
});

export default apiClient;
