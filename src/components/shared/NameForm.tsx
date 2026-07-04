"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nome é obrigatório")
    .max(100, "Nome deve ter no máximo 100 caracteres"),
})

type NameFormValues = z.infer<typeof nameSchema>

export interface NameFormSubmitError {
  message?: string
  fieldErrors?: {
    name?: string
  }
}

interface NameFormProps {
  onSubmit: (name: string) => Promise<void>
  isLoading: boolean
}

function isNameFormSubmitError(err: unknown): err is NameFormSubmitError {
  if (typeof err !== "object" || err === null) return false

  const candidate = err as Record<string, unknown>

  if (
    "message" in candidate &&
    candidate.message !== undefined &&
    typeof candidate.message !== "string"
  ) {
    return false
  }

  if (
    "fieldErrors" in candidate &&
    candidate.fieldErrors !== undefined &&
    (typeof candidate.fieldErrors !== "object" || candidate.fieldErrors === null)
  ) {
    return false
  }

  return true
}

export default function NameForm({ onSubmit, isLoading }: NameFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<NameFormValues>({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: "" },
  })

  async function handleFormSubmit(values: NameFormValues) {
    try {
      await onSubmit(values.name)
    } catch (err: unknown) {
      if (isNameFormSubmitError(err)) {
        if (err.fieldErrors?.name) {
          setError("name", { message: err.fieldErrors.name })
        }

        if (err.message) {
          setError("root", { message: err.message })
        }
        return
      }

      setError("root", { message: "Não foi possível salvar. Tente novamente." })
    }
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      {errors.root?.message && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
        >
          {errors.root.message}
        </p>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">Nome</Label>
        <Input id="name" type="text" autoFocus {...register("name")} />
        <p className="text-xs text-muted-foreground">
          Use um nome claro para facilitar identificação futura.
        </p>
        {errors.name?.message && (
          <p role="alert" className="text-sm text-destructive">
            {errors.name.message}
          </p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? "Salvando..." : "Salvar"}
      </Button>
    </form>
  )
}