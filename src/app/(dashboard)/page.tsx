"use client"

import { useEffect, useState } from "react"
import { useAuthStore } from "@/store/auth"
import { getMe } from "@/api/auth"

export default function DashboardPage() {
  const { user, workspace, setSession, accessToken } = useAuthStore()
  const [loading, setLoading] = useState(!user)

  useEffect(() => {
    if (user) return

    async function hydrate() {
      try {
        const me = await getMe()
        setSession(
          accessToken ?? "",
          { userId: me.userId, email: me.email, displayName: me.displayName },
          me.workspace
        )
      } finally {
        setLoading(false)
      }
    }

    hydrate()
  }, [user, accessToken, setSession])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-bold">
        Olá, {user?.displayName}!
      </h1>
      <p className="text-muted-foreground">
        Workspace: <span className="font-medium text-foreground">{workspace?.name}</span>
      </p>
    </div>
  )
}
