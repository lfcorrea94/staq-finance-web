"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AxiosError } from "axios"
import { format, parse } from "date-fns"
import { z } from "zod"
import { toast } from "sonner"
import { getAccounts } from "@/api/accounts"
import { getCategories } from "@/api/categories"
import { createTransaction, getTransactions } from "@/api/transactions"
import DataState from "@/components/shared/DataState"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { formatCents } from "@/lib/money"
import { useAuthStore } from "@/store/auth"
import type { AccountResponse } from "@/types/account"
import type { CategoryResponse } from "@/types/category"
import type {
  CreateTransactionRequest,
  TransactionFilters,
  TransactionResponse,
  TransactionType,
} from "@/types/transaction"

const allFilterValue = "__all__"
const uncategorizedFilterValue = "__uncategorized__"
const noCategoryFormValue = "__no_category__"

interface FilterFormState {
  from: string
  to: string
  accountId: string
  categoryId: string
  type: string
}

const defaultFilters: FilterFormState = {
  from: "",
  to: "",
  accountId: allFilterValue,
  categoryId: allFilterValue,
  type: allFilterValue,
}

const createTransactionSchema = z.object({
  accountId: z
    .string()
    .min(1, "Conta e obrigatoria.")
    .uuid("Conta invalida."),
  categoryId: z.string().uuid("Categoria invalida.").nullable().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data invalida."),
  description: z
    .string()
    .trim()
    .min(1, "Descricao e obrigatoria.")
    .max(255, "Descricao deve ter no maximo 255 caracteres."),
  type: z.union([z.literal(1), z.literal(2)]),
  amountCents: z
    .number()
    .int("Valor invalido.")
    .positive("Valor deve ser maior que zero."),
})

type CreateTransactionFormValues = z.infer<typeof createTransactionSchema>

interface ApiValidationErrorBody {
  message?: string
  errors?: Partial<Record<keyof CreateTransactionRequest, string[]>>
}

function getDefaultCreateValues(): CreateTransactionFormValues {
  return {
    accountId: "",
    categoryId: undefined,
    date: format(new Date(), "yyyy-MM-dd"),
    description: "",
    type: 2,
    amountCents: 0,
  }
}

function parseAmountInputToCents(value: string): number | null {
  const normalized = value
    .trim()
    .replace(/\s+/g, "")
    .replace(/^R\$/i, "")
    .replace(/\./g, "")
    .replace(",", ".")

  if (!normalized) {
    return null
  }

  const parsedValue = Number(normalized)

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    return null
  }

  return Math.round(parsedValue * 100)
}

function toTransactionFilters(filters: FilterFormState): TransactionFilters {
  const parsedType = Number(filters.type)

  return {
    from: filters.from || undefined,
    to: filters.to || undefined,
    accountId:
      filters.accountId !== allFilterValue ? filters.accountId : undefined,
    categoryId:
      filters.categoryId !== allFilterValue &&
      filters.categoryId !== uncategorizedFilterValue
        ? filters.categoryId
        : undefined,
    type: parsedType === 1 || parsedType === 2 ? parsedType : undefined,
  }
}

function formatTransactionDate(dateValue: string): string {
  try {
    return format(parse(dateValue, "yyyy-MM-dd", new Date()), "dd/MM/yyyy")
  } catch {
    return dateValue
  }
}

export default function TransactionsPage() {
  const workspace = useAuthStore((state) => state.workspace)
  const workspaceSlug = workspace?.slug
  const workspaceCurrency = workspace?.currency ?? "BRL"

  const [accounts, setAccounts] = useState<AccountResponse[]>([])
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [transactions, setTransactions] = useState<TransactionResponse[]>([])

  const [isBootstrapping, setIsBootstrapping] = useState(true)
  const [bootstrapError, setBootstrapError] = useState<string | null>(null)

  const [isLoadingTransactions, setIsLoadingTransactions] = useState(false)
  const [transactionsError, setTransactionsError] = useState<string | null>(null)

  const [draftFilters, setDraftFilters] = useState<FilterFormState>(defaultFilters)
  const [appliedFilters, setAppliedFilters] = useState<FilterFormState>(defaultFilters)

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [amountInput, setAmountInput] = useState("")

  const hasWorkspace = useMemo(() => Boolean(workspaceSlug), [workspaceSlug])

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<CreateTransactionFormValues>({
    resolver: zodResolver(createTransactionSchema),
    defaultValues: getDefaultCreateValues(),
  })

  const accountNameById = useMemo(
    () => new Map(accounts.map((account) => [account.id, account.name])),
    [accounts]
  )

  const categoryNameById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories]
  )

  const loadTransactions = useCallback(
    async (filters: FilterFormState) => {
      if (!workspaceSlug) {
        setTransactionsError("Workspace nao encontrado.")
        return
      }

      try {
        setIsLoadingTransactions(true)
        setTransactionsError(null)

        const apiFilters = toTransactionFilters(filters)
        const data = await getTransactions(workspaceSlug, apiFilters)

        if (filters.categoryId === uncategorizedFilterValue) {
          setTransactions(data.filter((transaction) => transaction.categoryId === null))
        } else {
          setTransactions(data)
        }
      } catch {
        setTransactionsError("Não foi possível carregar os lançamentos.")
      } finally {
        setIsLoadingTransactions(false)
      }
    },
    [workspaceSlug]
  )

  const loadDependencies = useCallback(async () => {
    if (!workspaceSlug) {
      setBootstrapError("Workspace nao encontrado.")
      setIsBootstrapping(false)
      return
    }

    try {
      setIsBootstrapping(true)
      setBootstrapError(null)
      setDraftFilters({ ...defaultFilters })
      setAppliedFilters({ ...defaultFilters })
      setTransactions([])

      const [accountsData, categoriesData] = await Promise.all([
        getAccounts(workspaceSlug),
        getCategories(workspaceSlug),
      ])

      setAccounts(accountsData)
      setCategories(categoriesData)

      await loadTransactions(defaultFilters)
    } catch {
      setBootstrapError("Não foi possível carregar contas e categorias.")
    } finally {
      setIsBootstrapping(false)
    }
  }, [workspaceSlug, loadTransactions])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadDependencies()
  }, [loadDependencies])

  function resetCreateForm() {
    reset(getDefaultCreateValues())
    setAmountInput("")
    setCreateError(null)
    clearErrors()
  }

  function handleAmountChange(rawValue: string) {
    setAmountInput(rawValue)

    const parsedCents = parseAmountInputToCents(rawValue)

    setValue("amountCents", parsedCents ?? 0, {
      shouldValidate: true,
      shouldDirty: true,
    })
  }

  function handleApplyFilters() {
    const nextFilters = { ...draftFilters }
    setAppliedFilters(nextFilters)
    void loadTransactions(nextFilters)
  }

  function handleClearFilters() {
    const clearedFilters = { ...defaultFilters }
    setDraftFilters(clearedFilters)
    setAppliedFilters(clearedFilters)
    void loadTransactions(clearedFilters)
  }

  const onSubmitCreateTransaction = handleSubmit(async (values) => {
    if (!workspaceSlug) {
      setCreateError("Workspace nao encontrado.")
      return
    }

    setIsCreating(true)
    setCreateError(null)

    try {
      const payload: CreateTransactionRequest = {
        accountId: values.accountId,
        categoryId: values.categoryId ?? null,
        date: values.date,
        description: values.description.trim(),
        type: values.type,
        amountCents: values.amountCents,
      }

      await createTransaction(workspaceSlug, payload)
      setIsCreateDialogOpen(false)
      resetCreateForm()
      await loadTransactions(appliedFilters)
      toast.success("Lançamento criado com sucesso.")
    } catch (err) {
      const axiosError = err as AxiosError<ApiValidationErrorBody>

      if (axiosError.response?.status === 404) {
        setCreateError("Conta ou categoria nao encontrada.")
        return
      }

      if (axiosError.response?.status === 400) {
        const responseData = axiosError.response.data
        const apiErrors = responseData?.errors

        if (apiErrors?.accountId?.[0]) {
          setError("accountId", { message: apiErrors.accountId[0] })
        }

        if (apiErrors?.categoryId?.[0]) {
          setError("categoryId", { message: apiErrors.categoryId[0] })
        }

        if (apiErrors?.date?.[0]) {
          setError("date", { message: apiErrors.date[0] })
        }

        if (apiErrors?.description?.[0]) {
          setError("description", { message: apiErrors.description[0] })
        }

        if (apiErrors?.type?.[0]) {
          const typeErrorMessage = apiErrors.type[0]
          setError("type", { message: typeErrorMessage })
        }

        if (apiErrors?.amountCents?.[0]) {
          setError("amountCents", { message: apiErrors.amountCents[0] })
        }

        setCreateError(responseData?.message ?? "Dados invalidos.")
        return
      }

      setCreateError("Não foi possível criar o lançamento. Tente novamente.")
    } finally {
      setIsCreating(false)
    }
  })

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Lançamentos</CardTitle>
          <CardDescription>Liste, filtre e crie os lançamentos do workspace</CardDescription>
          <CardAction>
            <Button
              onClick={() => {
                resetCreateForm()
                setIsCreateDialogOpen(true)
              }}
              disabled={!hasWorkspace || isBootstrapping}
            >
              Novo lançamento
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="space-y-6">
          <section className="space-y-4 rounded-xl border border-border/80 bg-muted/30 p-4">
            <div>
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Filtros
              </p>
              <p className="text-sm text-muted-foreground">
                Ajuste o período e os critérios para enxergar exatamente o que precisa.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-2">
                <p className="text-sm font-medium">De</p>
                <Input
                  type="date"
                  value={draftFilters.from}
                  onChange={(event) =>
                    setDraftFilters((previous) => ({
                      ...previous,
                      from: event.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Ate</p>
                <Input
                  type="date"
                  value={draftFilters.to}
                  onChange={(event) =>
                    setDraftFilters((previous) => ({
                      ...previous,
                      to: event.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Conta</p>
                <Select
                  value={draftFilters.accountId}
                  onValueChange={(value) =>
                    setDraftFilters((previous) => ({
                      ...previous,
                      accountId: value ?? allFilterValue,
                    }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Todas as contas">
                      {(value) => {
                        if (!value || value === allFilterValue) {
                          return "Todas as contas"
                        }

                        return accountNameById.get(String(value)) ?? "Conta"
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={allFilterValue}>Todas as contas</SelectItem>
                    {accounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Categoria</p>
                <Select
                  value={draftFilters.categoryId}
                  onValueChange={(value) =>
                    setDraftFilters((previous) => ({
                      ...previous,
                      categoryId: value ?? allFilterValue,
                    }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Todas as categorias">
                      {(value) => {
                        if (!value || value === allFilterValue) {
                          return "Todas as categorias"
                        }

                        if (value === uncategorizedFilterValue) {
                          return "Sem categoria"
                        }

                        return categoryNameById.get(String(value)) ?? "Categoria"
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={allFilterValue}>Todas as categorias</SelectItem>
                    <SelectItem value={uncategorizedFilterValue}>Sem categoria</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Tipo</p>
                <Select
                  value={draftFilters.type}
                  onValueChange={(value) =>
                    setDraftFilters((previous) => ({
                      ...previous,
                      type: value ?? allFilterValue,
                    }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Todos">
                      {(value) => {
                        if (!value || value === allFilterValue) {
                          return "Todos"
                        }

                        return value === "1" ? "Receita" : "Despesa"
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={allFilterValue}>Todos</SelectItem>
                    <SelectItem value="1">Receita</SelectItem>
                    <SelectItem value="2">Despesa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={handleApplyFilters}
                disabled={!hasWorkspace || isBootstrapping || isLoadingTransactions}
              >
                Filtrar
              </Button>
              <Button
                variant="outline"
                onClick={handleClearFilters}
                disabled={!hasWorkspace || isBootstrapping || isLoadingTransactions}
              >
                Limpar
              </Button>
            </div>
          </section>

          {isBootstrapping && (
            <DataState
              variant="loading"
              title="Preparando filtros e dependências"
              description="Carregando contas, categorias e parâmetros da tela."
            />
          )}

          {!isBootstrapping && bootstrapError && (
            <DataState
              variant="error"
              title="Não foi possível iniciar a tela"
              description={bootstrapError}
              action={
                <Button variant="outline" size="sm" onClick={() => void loadDependencies()}>
                  Tentar novamente
                </Button>
              }
            />
          )}

          {!isBootstrapping && !bootstrapError && isLoadingTransactions && (
            <DataState
              variant="loading"
              title="Carregando lançamentos"
              description="Aplicando filtros e buscando resultados atualizados."
            />
          )}

          {!isBootstrapping && !bootstrapError && !isLoadingTransactions && transactionsError && (
            <DataState
              variant="error"
              title="Falha ao carregar lançamentos"
              description={transactionsError}
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void loadTransactions(appliedFilters)}
                >
                  Tentar novamente
                </Button>
              }
            />
          )}

          {!isBootstrapping &&
            !bootstrapError &&
            !isLoadingTransactions &&
            !transactionsError &&
            transactions.length === 0 && (
              <DataState
                variant="empty"
                title="Nenhum lançamento encontrado"
                description="Tente ajustar os filtros ou criar um novo lançamento."
                action={
                  <Button
                    onClick={() => {
                      resetCreateForm()
                      setIsCreateDialogOpen(true)
                    }}
                    disabled={!hasWorkspace}
                  >
                    Novo lançamento
                  </Button>
                }
              />
            )}

          {!isBootstrapping &&
            !bootstrapError &&
            !isLoadingTransactions &&
            !transactionsError &&
            transactions.length > 0 && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Descricao</TableHead>
                    <TableHead>Conta</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction) => {
                    const isIncome = transaction.type === 1
                    const accountName = accountNameById.get(transaction.accountId) ?? "Conta"

                    return (
                      <TableRow key={transaction.id}>
                        <TableCell>{formatTransactionDate(transaction.date)}</TableCell>
                        <TableCell className="max-w-52 truncate sm:max-w-none">
                          {transaction.description}
                        </TableCell>
                        <TableCell>{accountName}</TableCell>
                        <TableCell>
                          {transaction.categoryId ? (
                            categoryNameById.get(transaction.categoryId) ?? "Categoria"
                          ) : (
                            <span className="text-muted-foreground">Sem categoria</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={isIncome ? "success" : "destructive"}>
                            {isIncome ? "Receita" : "Despesa"}
                          </Badge>
                        </TableCell>
                        <TableCell
                          className={cn(
                            "text-right font-mono text-sm font-semibold",
                            isIncome ? "text-green-700" : "text-destructive"
                          )}
                        >
                          {formatCents(transaction.amountCents, workspaceCurrency)}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
        </CardContent>
      </Card>

      <Dialog
        open={isCreateDialogOpen}
        onOpenChange={(open) => {
          setIsCreateDialogOpen(open)

          if (!open) {
            resetCreateForm()
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo lançamento</DialogTitle>
            <DialogDescription>Preencha os dados para criar um lançamento.</DialogDescription>
          </DialogHeader>

          {isCreateDialogOpen && (
            <form onSubmit={onSubmitCreateTransaction} className="space-y-5">
              <input type="hidden" {...register("amountCents", { valueAsNumber: true })} />

              {createError && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
                >
                  {createError}
                </p>
              )}

              <div className="space-y-2">
                <p className="text-sm font-medium">Conta</p>
                <Controller
                  control={control}
                  name="accountId"
                  render={({ field }) => (
                    <Select value={field.value || null} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecione uma conta">
                          {(value) => {
                            if (!value) {
                              return "Selecione uma conta"
                            }

                            return accountNameById.get(String(value)) ?? "Conta"
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {accounts.map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.accountId?.message && (
                  <p className="text-sm text-destructive">{errors.accountId.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Categoria (opcional)</p>
                <Controller
                  control={control}
                  name="categoryId"
                  render={({ field }) => (
                    <Select
                      value={
                        field.value === null
                          ? noCategoryFormValue
                          : (field.value ?? null)
                      }
                      onValueChange={(value) => {
                        if (value === null) {
                          field.onChange(undefined)
                          return
                        }

                        field.onChange(value === noCategoryFormValue ? null : value)
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecione uma categoria">
                          {(value) => {
                            if (!value) {
                              return "Selecione uma categoria"
                            }

                            if (value === noCategoryFormValue) {
                              return "Sem categoria"
                            }

                            return categoryNameById.get(String(value)) ?? "Categoria"
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={noCategoryFormValue}>Sem categoria</SelectItem>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.categoryId?.message && (
                  <p className="text-sm text-destructive">{errors.categoryId.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Data</p>
                <Input type="date" {...register("date")} />
                {errors.date?.message && (
                  <p className="text-sm text-destructive">{errors.date.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Descricao</p>
                <Input type="text" {...register("description")} />
                {errors.description?.message && (
                  <p className="text-sm text-destructive">{errors.description.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Tipo</p>
                <Controller
                  control={control}
                  name="type"
                  render={({ field }) => (
                    <Select
                      value={String(field.value)}
                      onValueChange={(value) =>
                        field.onChange(Number(value) as TransactionType)
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecione o tipo">
                          {(value) => {
                            if (!value) {
                              return "Selecione o tipo"
                            }

                            return value === "1" ? "Receita" : "Despesa"
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Receita</SelectItem>
                        <SelectItem value="2">Despesa</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.type?.message && (
                  <p className="text-sm text-destructive">{errors.type.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Valor (em reais)</p>
                <Input
                  type="text"
                  placeholder="150,00"
                  value={amountInput}
                  onChange={(event) => handleAmountChange(event.target.value)}
                />
                {errors.amountCents?.message && (
                  <p className="text-sm text-destructive">{errors.amountCents.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isCreating}>
                {isCreating ? "Salvando..." : "Salvar"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}