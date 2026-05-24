import { useAuthStore } from "@/store/auth"

export function useAuth() {
  const { user, workspace, accessToken, setSession, clearSession } =
    useAuthStore()

  return { user, workspace, accessToken, setSession, clearSession }
}
