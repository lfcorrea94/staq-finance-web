"use client"

import { useAuthStore } from "@/store/auth"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

export default function Header() {
  const { user, clearSession } = useAuthStore()
  const router = useRouter()

  async function handleLogout() {
    clearSession()
    await fetch("/api/auth/clear-cookie", { method: "POST" })
    router.push("/login")
  }

  return (
    <header className="flex items-center justify-between border-b px-6 py-3 bg-white">
      <span className="text-sm font-medium text-muted-foreground">
        {user?.displayName ?? ""}
      </span>
      <Button variant="outline" size="sm" onClick={handleLogout}>
        Logout
      </Button>
    </header>
  )
}
