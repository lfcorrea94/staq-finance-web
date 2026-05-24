import axios from "axios"
import { useAuthStore } from "@/store/auth"

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let isRefreshing = false
let refreshSubscribers: Array<(token: string) => void> = []

function subscribeTokenRefresh(cb: (token: string) => void) {
  refreshSubscribers.push(cb)
}

function onTokenRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token))
  refreshSubscribers = []
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as typeof error.config & {
      _retry?: boolean
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve) => {
          subscribeTokenRefresh((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            resolve(apiClient(originalRequest))
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const refreshRes = await fetch("/api/auth/get-refresh-token")
        if (!refreshRes.ok) throw new Error("No refresh token")

        const { refreshToken } = await refreshRes.json() as { refreshToken: string }

        const { data } = await axios.post<{
          accessToken: string
          refreshToken: string
          expiresIn: number
        }>(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/refresh`,
          { token: refreshToken }
        )

        useAuthStore.getState().setSession(
          data.accessToken,
          useAuthStore.getState().user!,
          useAuthStore.getState().workspace!
        )

        await fetch("/api/auth/set-cookie", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: data.refreshToken }),
        })

        onTokenRefreshed(data.accessToken)
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`
        return apiClient(originalRequest)
      } catch {
        useAuthStore.getState().clearSession()
        await fetch("/api/auth/clear-cookie", { method: "POST" })
        window.location.href = "/login"
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default apiClient
