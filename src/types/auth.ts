export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  displayName: string
  workspaceName: string
}

export interface AuthResponse {
  accessToken: string
  expiresIn: number
  refreshToken: string
}

export interface WorkspaceInfo {
  name: string
  slug: string
  currency: string
}

export interface MeResponse {
  userId: string
  email: string
  displayName: string
  createdAt: string
  workspace: WorkspaceInfo
}

export interface RegisterResponse {
  userId: string
  email: string
  displayName: string
  workspace: WorkspaceInfo
}
