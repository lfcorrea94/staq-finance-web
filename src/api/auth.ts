import apiClient from "@/api/client"
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  MeResponse,
  RegisterResponse,
} from "@/types/auth"

export async function login(data: LoginRequest): Promise<AuthResponse> {
  const res = await apiClient.post<AuthResponse>("/api/proxy/auth/login", data)
  return res.data
}

export async function register(
  data: RegisterRequest
): Promise<RegisterResponse> {
  const res = await apiClient.post<RegisterResponse>("/api/proxy/auth/register", data)
  return res.data
}

export async function refresh(token: string): Promise<AuthResponse> {
  const res = await apiClient.post<AuthResponse>("/api/proxy/auth/refresh", {
    token,
  })
  return res.data
}

export async function getMe(accessToken?: string): Promise<MeResponse> {
  const res = await apiClient.get<MeResponse>("/api/proxy/me", {
    headers: accessToken
      ? {
          Authorization: `Bearer ${accessToken}`,
        }
      : undefined,
  })
  return res.data
}
