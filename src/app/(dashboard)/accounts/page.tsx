"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { AxiosError } from "axios"
import { format } from "date-fns"
import { toast } from "sonner"
import { createAccount, getAccounts } from "@/api/accounts"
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
import type { AccountResponse } from "@/types/account"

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
    return { message: "Já existe uma conta com esse nome." }
  }

  if (err.response?.status === 400) {
    const nameError = err.response.data?.errors?.name?.[0]
    return {
      message: err.response.data?.message ?? "Dados inválidos.",
      fieldErrors: nameError ? { name: nameError } : undefined,
    }
  }

  return { message: "Não foi possível criar a conta. Tente novamente." }
}

export default function AccountsPage() {
  const workspaceSlug = useAuthStore((state) => state.workspace?.slug)

  const [accounts, setAccounts] = useState<AccountResponse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)

  const hasWorkspace = useMemo(() => Boolean(workspaceSlug), [workspaceSlug])

  const loadAccounts = useCallback(async () => {
    if (!workspaceSlug) {
      setListError("Workspace não encontrado.")
      setIsLoading(false)
      return
    }

    try {
      setListError(null)
      const data = await getAccounts(workspaceSlug)
      setAccounts(data)
    } catch {
      setListError("Não foi possível carregar as contas.")
    } finally {
      setIsLoading(false)
    }
  }, [workspaceSlug])

  useEffect(() => {
    setIsLoading(true)
    void loadAccounts()
  }, [loadAccounts])

  async function handleCreateAccount(name: string) {
    if (!workspaceSlug) {
      throw { message: "Workspace não encontrado." } satisfies NameFormSubmitError
    }

    setIsCreating(true)

    try {
      const createdAccount = await createAccount(workspaceSlug, { name })

      setAccounts((previous) => [...previous, createdAccount])
      setIsCreateDialogOpen(false)
      toast.success("Conta criada com sucesso.")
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
          <CardTitle>Contas</CardTitle>
          <CardDescription>Gerencie as contas do seu workspace</CardDescription>
          <CardAction>
            <Button onClick={() => setIsCreateDialogOpen(true)} disabled={!hasWorkspace}>
              Nova conta
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent>
          {isLoading && (
            <p className="text-sm text-muted-foreground">Carregando contas...</p>
          )}

          {!isLoading && listError && (
            <div className="flex items-center gap-3">
              <p className="text-sm font-medium text-destructive">{listError}</p>
              <Button variant="outline" size="sm" onClick={() => void loadAccounts()}>
                Tentar novamente
              </Button>
            </div>
          )}

          {!isLoading && !listError && accounts.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma conta cadastrada.</p>
          )}

          {!isLoading && !listError && accounts.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Criado em</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account) => (
                  <TableRow key={account.id}>
                    <TableCell>{account.name}</TableCell>
                    <TableCell>{format(new Date(account.createdAt), "dd/MM/yyyy HH:mm")}</TableCell>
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
            <DialogTitle>Nova conta</DialogTitle>
            <DialogDescription>Preencha o nome da conta para criar.</DialogDescription>
          </DialogHeader>
          {isCreateDialogOpen && (
            <NameForm onSubmit={handleCreateAccount} isLoading={isCreating} />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}