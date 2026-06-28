"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { AxiosError } from "axios"
import { format } from "date-fns"
import { toast } from "sonner"
import { createCategory, getCategories } from "@/api/categories"
import NameForm, { type NameFormSubmitError } from "@/components/shared/NameForm"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAuthStore } from "@/store/auth"
import type { CategoryResponse } from "@/types/category"

interface ApiValidationErrorBody {
  message?: string
  errors?: {
    name?: string[]
  }
}

function toNameFormError(
  err: AxiosError<ApiValidationErrorBody>
): NameFormSubmitError {
  if (err.response?.status === 409) {
    return { message: "Já existe uma categoria com esse nome." }
  }

  if (err.response?.status === 400) {
    const nameError = err.response.data?.errors?.name?.[0]
    return {
      message: err.response.data?.message ?? "Dados inválidos.",
      fieldErrors: nameError ? { name: nameError } : undefined,
    }
  }

  return { message: "Não foi possível criar a categoria. Tente novamente." }
}

export default function CategoriesPage() {
  const workspaceSlug = useAuthStore((state) => state.workspace?.slug)

  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)

  const hasWorkspace = useMemo(() => Boolean(workspaceSlug), [workspaceSlug])

  const loadCategories = useCallback(async () => {
    if (!workspaceSlug) {
      setListError("Workspace não encontrado.")
      setIsLoading(false)
      return
    }

    try {
      setListError(null)
      const data = await getCategories(workspaceSlug)
      setCategories(data)
    } catch {
      setListError("Não foi possível carregar as categorias.")
    } finally {
      setIsLoading(false)
    }
  }, [workspaceSlug])

  useEffect(() => {
    setIsLoading(true)
    void loadCategories()
  }, [loadCategories])

  async function handleCreateCategory(name: string) {
    if (!workspaceSlug) {
      throw { message: "Workspace não encontrado." } satisfies NameFormSubmitError
    }

    setIsCreating(true)

    try {
      const createdCategory = await createCategory(workspaceSlug, { name })

      setCategories((previous) => [...previous, createdCategory])
      setIsCreateDialogOpen(false)
      toast.success("Categoria criada com sucesso.")
    } catch (err) {
      throw toNameFormError(err as AxiosError<ApiValidationErrorBody>)
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Categorias</CardTitle>
          <CardDescription>Gerencie as categorias do seu workspace</CardDescription>
          <CardAction>
            <Button onClick={() => setIsCreateDialogOpen(true)} disabled={!hasWorkspace}>
              Nova categoria
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent>
          {isLoading && (
            <p className="text-sm text-muted-foreground">Carregando categorias...</p>
          )}

          {!isLoading && listError && (
            <div className="flex items-center gap-3">
              <p className="text-sm font-medium text-destructive">{listError}</p>
              <Button variant="outline" size="sm" onClick={() => void loadCategories()}>
                Tentar novamente
              </Button>
            </div>
          )}

          {!isLoading && !listError && categories.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma categoria cadastrada.</p>
          )}

          {!isLoading && !listError && categories.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Criado em</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>{category.name}</TableCell>
                    <TableCell>{format(new Date(category.createdAt), "dd/MM/yyyy HH:mm")}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova categoria</DialogTitle>
            <DialogDescription>Preencha o nome da categoria para criar.</DialogDescription>
          </DialogHeader>
          {isCreateDialogOpen && (
            <NameForm onSubmit={handleCreateCategory} isLoading={isCreating} />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}