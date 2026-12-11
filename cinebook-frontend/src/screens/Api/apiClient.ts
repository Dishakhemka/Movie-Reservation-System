import { create } from "axios";
import { clearTokens, getToken, setToken } from "./tokenStore";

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
    const token = await getToken("authToken");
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
    const refreshToken = await getToken("refreshToken");
    if (!refreshToken) return Promise.reject(error);

    try {
        const refreshed = await refreshClient.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
        await setToken("authToken", refreshed.data.data.accessToken);
        await setToken("refreshToken", refreshed.data.data.refreshToken);
        request.headers.Authorization = `Bearer ${refreshed.data.data.accessToken}`;
        return apiClient(request);
    } catch (refreshError) {
        await clearTokens();
        return Promise.reject(refreshError);
    }
});

export default apiClient;
