import { create } from "zustand"

interface UserInfo {
  userId: string
  email: string
  displayName: string
}

interface WorkspaceInfo {
  name: string
  slug: string
  currency: string
}

interface AuthState {
  accessToken: string | null
  user: UserInfo | null
  workspace: WorkspaceInfo | null
  setSession: (
    token: string,
    user: UserInfo,
    workspace: WorkspaceInfo
  ) => void
  clearSession: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  workspace: null,
  setSession: (token, user, workspace) =>
    set({ accessToken: token, user, workspace }),
  clearSession: () => set({ accessToken: null, user: null, workspace: null }),
}))
