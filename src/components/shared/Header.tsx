"use client"

import { useAuthStore } from "@/store/auth"
import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { LogOut, UserRound } from "lucide-react"

const routeContext: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Dashboard",
    subtitle: "Acompanhe sua saúde financeira em tempo real.",
  },
  "/accounts": {
    title: "Contas",
    subtitle: "Organize as contas do seu workspace.",
  },
  "/categories": {
    title: "Categorias",
    subtitle: "Padronize suas classificações para melhorar análises.",
  },
  "/transactions": {
    title: "Lançamentos",
    subtitle: "Registre e filtre receitas e despesas com rapidez.",
  },
  "/recurring-transactions": {
    title: "Recorrências",
    subtitle: "Automatize lançamentos periódicos com segurança.",
  },
}

function getRouteContext(pathname: string) {
  if (pathname === "/") {
    return routeContext["/"]
  }

  const matchedKey = Object.keys(routeContext)
    .filter((key) => key !== "/")
    .find((key) => pathname.startsWith(key))

  if (!matchedKey) {
    return routeContext["/"]
  }

  return routeContext[matchedKey]
}

export default function Header() {
  const { user, clearSession } = useAuthStore()
  const router = useRouter()
  const pathname = usePathname()

  const pageContext = getRouteContext(pathname)

  async function handleLogout() {
    clearSession()
    await fetch("/api/auth/clear-cookie", { method: "POST" })
    router.push("/login")
  }

  return (
    <header className="sticky top-0 z-20 border-b border-border/80 bg-background/90 px-4 py-4 backdrop-blur-sm md:px-8">
      <div className="mx-auto flex w-full max-w-7xl items-start justify-between gap-3">
        <div>
          <h1 className="text-balance text-xl font-semibold md:text-2xl">
            {pageContext.title}
          </h1>
          <p className="text-sm text-muted-foreground">{pageContext.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 rounded-full border border-border/80 bg-card px-3 py-2 md:flex">
            <span className="rounded-full bg-primary/15 p-1 text-primary">
              <UserRound className="size-3.5" aria-hidden="true" />
            </span>
            <span className="max-w-40 truncate text-sm font-medium text-foreground">
              {user?.displayName ?? "Usuário"}
            </span>
          </div>

          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="size-4" aria-hidden="true" />
            Sair
          </Button>
        </div>
      </div>
    </header>
  )
}
