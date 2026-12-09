import apiClient from "./apiClient";

export interface SignupPayload {
    name: string;
    email: string;
    password: string;
}

export interface LoginPayload {
    email: string;
    password: string;
}

export interface User {
    id: string;
    name: string;
    email: string;
    role?: string;
    createdAt?: string;
}

interface AuthResponse {
    success: boolean;
    message: string;
    data: {
        accessToken: string;
        refreshToken: string;
        user: User;
    };
}

export const signupApi = async (payload: SignupPayload) => {
    const response = await apiClient.post(
        "/auth/register",
        payload
    );

    return response.data;
};

export const loginApi = async (
    payload: LoginPayload
): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>(
        "/auth/login",
        payload
    );

    return response.data;
};

export const meApi = async () => (await apiClient.get<{ success: boolean; data: User }>("/auth/me")).data.data;

export const logoutApi = async () => apiClient.post("/auth/logout");
