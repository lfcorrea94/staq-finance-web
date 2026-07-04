"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useState } from "react"
import { login } from "@/api/auth"
import { getMe } from "@/api/auth"
import { useAuthStore } from "@/store/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { AxiosError } from "axios"

const loginSchema = z.object({
  email: z.string().email("E-mail inválido"),
  password: z.string().min(1, "Senha é obrigatória"),
})

type LoginForm = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const { setSession } = useAuthStore()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) })

  async function onSubmit(values: LoginForm) {
    setServerError(null)
    try {
      const authResponse = await login(values)

      await fetch("/api/auth/set-cookie", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: authResponse.refreshToken }),
      })

      const me = await getMe(authResponse.accessToken)

      setSession(authResponse.accessToken, {
        userId: me.userId,
        email: me.email,
        displayName: me.displayName,
      }, me.workspace)

      router.push("/")
    } catch (err) {
      const axiosErr = err as AxiosError
      if (axiosErr.response?.status === 401) {
        setServerError("E-mail ou senha inválidos.")
      } else if (axiosErr.response?.status === 400) {
        setServerError("Dados inválidos. Verifique os campos e tente novamente.")
      } else {
        setServerError("Ocorreu um erro. Tente novamente.")
      }
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.1fr_0.9fr]">
      <section className="hidden border-r border-border/70 bg-[linear-gradient(140deg,oklch(0.97_0.02_221),oklch(0.95_0.03_160))] p-10 lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="font-heading text-2xl font-semibold text-foreground">staq finance</p>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Painel financeiro com clareza real para decisões melhores, todos os dias.
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-primary/20 bg-white/75 p-6 shadow-lg">
          <p className="font-heading text-xl font-semibold text-foreground">
            Tenha controle do que entra, sai e recorrências futuras em uma só visão.
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Categorize, acompanhe tendências e reduza surpresas no fim do mês com uma experiência simples e confiável.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Entrar</CardTitle>
            <CardDescription>Acesse sua conta para continuar sua gestão financeira.</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <CardContent className="space-y-5">
              {serverError && (
                <p
                  role="alert"
                  aria-live="polite"
                  className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
                >
                  {serverError}
                </p>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@exemplo.com"
                  aria-invalid={Boolean(errors.email)}
                  {...register("email")}
                />
                {errors.email && (
                  <p role="alert" className="text-sm text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  aria-invalid={Boolean(errors.password)}
                  {...register("password")}
                />
                {errors.password && (
                  <p role="alert" className="text-sm text-destructive">
                    {errors.password.message}
                  </p>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Entrando..." : "Entrar"}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Não tem uma conta?{" "}
                <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">
                  Cadastre-se
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </section>
    </div>
  )
}
