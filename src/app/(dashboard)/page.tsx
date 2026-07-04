"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { useAuthStore } from "@/store/auth"
import { getMe } from "@/api/auth"
import DataState from "@/components/shared/DataState"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function DashboardPage() {
  const { user, workspace, setSession, accessToken } = useAuthStore()
  const [loading, setLoading] = useState(!user)
  const [loadError, setLoadError] = useState<string | null>(null)

  const hydrateSession = useCallback(async () => {
    if (user) {
      setLoading(false)
      return
    }

    try {
      setLoadError(null)
      setLoading(true)

      const me = await getMe()
      setSession(
        accessToken ?? "",
        { userId: me.userId, email: me.email, displayName: me.displayName },
        me.workspace
      )
    } catch {
      setLoadError("Não foi possível carregar os dados do dashboard.")
    } finally {
      setLoading(false)
    }
  }, [user, accessToken, setSession])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void hydrateSession()
  }, [hydrateSession])

  if (loading) {
    return (
      <DataState
        variant="loading"
        title="Carregando dashboard"
        description="Estamos preparando seu resumo financeiro."
      />
    )
  }

  if (loadError) {
    return (
      <DataState
        variant="error"
        title="Falha ao carregar dashboard"
        description={loadError}
        action={
          <Button variant="outline" size="sm" onClick={() => void hydrateSession()}>
            Tentar novamente
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border/80 bg-[linear-gradient(140deg,oklch(0.98_0.02_221),oklch(0.97_0.03_160))] p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Badge variant="secondary">Bem-vindo</Badge>
            <h2 className="text-balance text-2xl font-semibold md:text-3xl">
              Olá, {user?.displayName}.
            </h2>
            <p className="text-sm text-muted-foreground md:text-base">
              Este é o resumo inicial do workspace
              <span className="font-semibold text-foreground"> {workspace?.name}</span>.
            </p>
          </div>
          <Badge variant="outline">Moeda: {workspace?.currency ?? "BRL"}</Badge>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Workspace</CardTitle>
            <CardDescription>Ambiente ativo para lançamentos e categorias.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold text-foreground">{workspace?.name ?? "Sem nome"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Usuário</CardTitle>
            <CardDescription>Perfil responsável pelo acompanhamento.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold text-foreground">{user?.displayName ?? "Usuário"}</p>
            <p className="text-sm text-muted-foreground">{user?.email ?? ""}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Próximo passo</CardTitle>
            <CardDescription>Comece com contas e categorias para estruturar os dados.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button size="sm" nativeButton={false} render={<Link href="/accounts" />}>
              Ver contas
            </Button>
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={<Link href="/categories" />}
            >
              Ver categorias
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/transactions"
          className="rounded-xl border border-border/80 bg-card px-4 py-4 text-sm transition-colors hover:border-primary/45 hover:bg-accent/35"
        >
          <p className="font-semibold">Lançamentos</p>
          <p className="mt-1 text-muted-foreground">Registrar receitas e despesas do dia a dia.</p>
        </Link>
        <Link
          href="/recurring-transactions"
          className="rounded-xl border border-border/80 bg-card px-4 py-4 text-sm transition-colors hover:border-primary/45 hover:bg-accent/35"
        >
          <p className="font-semibold">Recorrências</p>
          <p className="mt-1 text-muted-foreground">Automatizar eventos financeiros repetitivos.</p>
        </Link>
      </section>
    </div>
  )
}
