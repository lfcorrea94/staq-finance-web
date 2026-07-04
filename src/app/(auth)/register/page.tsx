"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useState } from "react"
import { register as registerUser } from "@/api/auth"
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

const registerSchema = z.object({
  email: z
    .string()
    .email("E-mail inválido")
    .max(254, "E-mail muito longo"),
  password: z
    .string()
    .min(8, "Mínimo de 8 caracteres")
    .regex(/[A-Z]/, "Deve conter ao menos uma letra maiúscula")
    .regex(/[a-z]/, "Deve conter ao menos uma letra minúscula")
    .regex(/[0-9]/, "Deve conter ao menos um número"),
  displayName: z
    .string()
    .min(1, "Nome é obrigatório")
    .max(100, "Nome muito longo"),
  workspaceName: z
    .string()
    .min(2, "Nome do workspace deve ter ao menos 2 caracteres")
    .max(80, "Nome do workspace muito longo"),
})

type RegisterForm = z.infer<typeof registerSchema>

export default function RegisterPage() {
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) })

  async function onSubmit(values: RegisterForm) {
    setServerError(null)
    try {
      await registerUser(values)
      router.push("/login?registered=true")
    } catch (err) {
      const axiosErr = err as AxiosError
      if (axiosErr.response?.status === 409) {
        setServerError("Este e-mail já está cadastrado.")
      } else if (axiosErr.response?.status === 400) {
        setServerError("Dados inválidos. Verifique os campos e tente novamente.")
      } else {
        setServerError("Ocorreu um erro. Tente novamente.")
      }
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[0.95fr_1.05fr]">
      <section className="order-2 flex items-center justify-center px-4 py-10 sm:px-6 lg:order-1">
        <Card className="w-full max-w-xl">
          <CardHeader>
            <CardTitle>Criar conta</CardTitle>
            <CardDescription>
              Comece em minutos. Depois você poderá organizar contas, categorias e lançamentos.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {serverError && (
                <p
                  role="alert"
                  aria-live="polite"
                  className="sm:col-span-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
                >
                  {serverError}
                </p>
              )}
              <div className="space-y-2 sm:col-span-2">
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
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Crie uma senha forte"
                  aria-invalid={Boolean(errors.password)}
                  {...register("password")}
                />
                <p className="text-xs text-muted-foreground">
                  Use 8+ caracteres, com maiúscula, minúscula e número.
                </p>
                {errors.password && (
                  <p role="alert" className="text-sm text-destructive">
                    {errors.password.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="displayName">Seu nome</Label>
                <Input
                  id="displayName"
                  type="text"
                  autoComplete="name"
                  placeholder="Como podemos te chamar?"
                  aria-invalid={Boolean(errors.displayName)}
                  {...register("displayName")}
                />
                {errors.displayName && (
                  <p role="alert" className="text-sm text-destructive">
                    {errors.displayName.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="workspaceName">Nome do workspace</Label>
                <Input
                  id="workspaceName"
                  type="text"
                  placeholder="Ex.: Finanças Casa"
                  aria-invalid={Boolean(errors.workspaceName)}
                  {...register("workspaceName")}
                />
                {errors.workspaceName && (
                  <p role="alert" className="text-sm text-destructive">
                    {errors.workspaceName.message}
                  </p>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Cadastrando..." : "Criar conta"}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Já tem uma conta?{" "}
                <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
                  Entrar
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </section>

      <section className="order-1 border-b border-border/70 bg-[linear-gradient(140deg,oklch(0.95_0.03_160),oklch(0.97_0.02_221))] p-8 lg:order-2 lg:border-l lg:border-b-0 lg:p-10">
        <div className="mx-auto flex h-full max-w-xl flex-col justify-between gap-6">
          <div>
            <p className="font-heading text-2xl font-semibold text-foreground">staq finance</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Experiência financeira profissional, com linguagem simples e foco no que importa.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border/70 bg-card/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Clareza</p>
              <p className="mt-2 text-sm font-medium">Visão organizada de receitas e despesas.</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-card/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Agilidade</p>
              <p className="mt-2 text-sm font-medium">Fluxos rápidos para cadastrar e filtrar dados.</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-card/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Confiabilidade</p>
              <p className="mt-2 text-sm font-medium">Feedback de estado claro em cada etapa.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
