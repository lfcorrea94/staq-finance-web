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
import {
  createRecurringTransaction,
  getRecurringTransactions,
  runRecurringTransactions,
} from "@/api/recurring-transactions"
import DataState from "@/components/shared/DataState"
import { Badge } from "@/components/ui/badge"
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
import { formatCents } from "@/lib/money"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/auth"
import type { AccountResponse } from "@/types/account"
import type { CategoryResponse } from "@/types/category"
import type {
  CreateRecurringTransactionRequest,
  Frequency,
  RecurringTransactionResponse,
} from "@/types/recurring-transaction"
import type { TransactionType } from "@/types/transaction"

const noCategoryFormValue = "__no_category__"

const createRecurringTransactionSchema = z
  .object({
    accountId: z
      .string()
      .min(1, "Conta e obrigatoria.")
      .uuid("Conta invalida."),
    categoryId: z.string().uuid("Categoria invalida.").nullable().optional(),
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
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inicial invalida."),
    endDate: z
      .union([
        z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data final invalida."),
        z.literal(""),
        z.undefined(),
      ])
      .transform((value) => (value ? value : undefined)),
    frequency: z.union([z.literal(1), z.literal(2)]),
    interval: z
      .number()
      .int("Intervalo invalido.")
      .min(1, "Intervalo deve ser maior ou igual a 1."),
  })
  .superRefine((value, context) => {
    if (value.endDate && value.endDate < value.startDate) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "Data final deve ser maior ou igual a data inicial.",
      })
    }
  })

type CreateRecurringTransactionFormValues = z.infer<
  typeof createRecurringTransactionSchema
>

interface ApiValidationErrorBody {
  message?: string
  errors?: Partial<Record<keyof CreateRecurringTransactionRequest, string[]>>
}

function getTodayDateString(): string {
  return format(new Date(), "yyyy-MM-dd")
}

function getDefaultCreateValues(): CreateRecurringTransactionFormValues {
  return {
    accountId: "",
    categoryId: undefined,
    description: "",
    type: 2,
    amountCents: 0,
    startDate: getTodayDateString(),
    endDate: undefined,
    frequency: 1,
    interval: 1,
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

function formatDate(dateValue: string): string {
  try {
    return format(parse(dateValue, "yyyy-MM-dd", new Date()), "dd/MM/yyyy")
  } catch {
    return dateValue
  }
}

function formatFrequency(frequency: Frequency, interval: number): string {
  const label = frequency === 1 ? "Mensal" : "Semanal"
  const singularUnit = frequency === 1 ? "mes" : "semana"
  const pluralUnit = frequency === 1 ? "meses" : "semanas"
  const unit = interval === 1 ? singularUnit : pluralUnit

  return `${label} (a cada ${interval} ${unit})`
}

export default function RecurringTransactionsPage() {
  const workspace = useAuthStore((state) => state.workspace)
  const workspaceSlug = workspace?.slug
  const workspaceCurrency = workspace?.currency ?? "BRL"

  const [accounts, setAccounts] = useState<AccountResponse[]>([])
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [recurringTransactions, setRecurringTransactions] = useState<
    RecurringTransactionResponse[]
  >([])

  const [isBootstrapping, setIsBootstrapping] = useState(true)
  const [bootstrapError, setBootstrapError] = useState<string | null>(null)

  const [isLoadingRecurring, setIsLoadingRecurring] = useState(false)
  const [recurringError, setRecurringError] = useState<string | null>(null)

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isRunDialogOpen, setIsRunDialogOpen] = useState(false)

  const [isCreating, setIsCreating] = useState(false)
  const [isRunning, setIsRunning] = useState(false)

  const [createError, setCreateError] = useState<string | null>(null)
  const [runError, setRunError] = useState<string | null>(null)

  const [amountInput, setAmountInput] = useState("")
  const [runUntil, setRunUntil] = useState(getTodayDateString())

  const hasWorkspace = useMemo(() => Boolean(workspaceSlug), [workspaceSlug])

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<CreateRecurringTransactionFormValues>({
    resolver: zodResolver(createRecurringTransactionSchema),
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

  const loadRecurringTransactions = useCallback(async () => {
    if (!workspaceSlug) {
      setRecurringError("Workspace nao encontrado.")
      return
    }

    try {
      setIsLoadingRecurring(true)
      setRecurringError(null)

      const data = await getRecurringTransactions(workspaceSlug)
      setRecurringTransactions(data)
    } catch {
      setRecurringError("Não foi possível carregar as recorrências.")
    } finally {
      setIsLoadingRecurring(false)
    }
  }, [workspaceSlug])

  const loadDependencies = useCallback(async () => {
    if (!workspaceSlug) {
      setBootstrapError("Workspace nao encontrado.")
      setIsBootstrapping(false)
      return
    }

    try {
      setIsBootstrapping(true)
      setBootstrapError(null)
      setRecurringError(null)

      const [accountsData, categoriesData] = await Promise.all([
        getAccounts(workspaceSlug),
        getCategories(workspaceSlug),
      ])

      setAccounts(accountsData)
      setCategories(categoriesData)

      try {
        await runRecurringTransactions(workspaceSlug, getTodayDateString())
      } catch {
        // Silent by requirement.
      }

      const recurringData = await getRecurringTransactions(workspaceSlug)
      setRecurringTransactions(recurringData)
    } catch {
      setBootstrapError("Não foi possível carregar contas, categorias e recorrências.")
    } finally {
      setIsBootstrapping(false)
    }
  }, [workspaceSlug])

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

  const onSubmitCreateRecurringTransaction = handleSubmit(async (values) => {
    if (!workspaceSlug) {
      setCreateError("Workspace nao encontrado.")
      return
    }

    setIsCreating(true)
    setCreateError(null)

    try {
      const payload: CreateRecurringTransactionRequest = {
        accountId: values.accountId,
        categoryId: values.categoryId ?? null,
        description: values.description.trim(),
        type: values.type,
        amountCents: values.amountCents,
        startDate: values.startDate,
        endDate: values.endDate ?? null,
        frequency: values.frequency,
        interval: values.interval,
      }

      await createRecurringTransaction(workspaceSlug, payload)

      setIsCreateDialogOpen(false)
      resetCreateForm()
      await loadRecurringTransactions()
      toast.success("Recorrência criada com sucesso.")
    } catch (err) {
      const axiosError = err as AxiosError<ApiValidationErrorBody>

      if (axiosError.response?.status === 404) {
        setCreateError("Conta ou categoria não encontrada.")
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

        if (apiErrors?.description?.[0]) {
          setError("description", { message: apiErrors.description[0] })
        }

        if (apiErrors?.type?.[0]) {
          setError("type", { message: apiErrors.type[0] })
        }

        if (apiErrors?.amountCents?.[0]) {
          setError("amountCents", { message: apiErrors.amountCents[0] })
        }

        if (apiErrors?.startDate?.[0]) {
          setError("startDate", { message: apiErrors.startDate[0] })
        }

        if (apiErrors?.endDate?.[0]) {
          setError("endDate", { message: apiErrors.endDate[0] })
        }

        if (apiErrors?.frequency?.[0]) {
          setError("frequency", { message: apiErrors.frequency[0] })
        }

        if (apiErrors?.interval?.[0]) {
          setError("interval", { message: apiErrors.interval[0] })
        }

        setCreateError(responseData?.message ?? "Dados invalidos.")
        return
      }

      setCreateError("Não foi possível criar a recorrência. Tente novamente.")
    } finally {
      setIsCreating(false)
    }
  })

  async function handleRunRecurringTransactions() {
    if (!workspaceSlug) {
      setRunError("Workspace nao encontrado.")
      return
    }

    if (!runUntil) {
      setRunError("Informe uma data para executar as recorrências.")
      return
    }

    setIsRunning(true)
    setRunError(null)

    try {
      const data = await runRecurringTransactions(workspaceSlug, runUntil)

      if (data.generatedCount > 0) {
        toast.success(`${data.generatedCount} lançamento(s) gerado(s).`)
      } else {
        toast.success("Nenhum lançamento pendente.")
      }

      setIsRunDialogOpen(false)
      await loadRecurringTransactions()
    } catch {
      setRunError("Não foi possível executar as recorrências.")
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Recorrências</CardTitle>
          <CardDescription>
            Liste, execute e crie recorrências do workspace
          </CardDescription>
          <CardAction>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setRunUntil(getTodayDateString())
                  setRunError(null)
                  setIsRunDialogOpen(true)
                }}
                disabled={!hasWorkspace || isBootstrapping || isLoadingRecurring}
              >
                Executar recorrências
              </Button>
              <Button
                onClick={() => {
                  resetCreateForm()
                  setIsCreateDialogOpen(true)
                }}
                disabled={!hasWorkspace || isBootstrapping}
              >
                Nova recorrência
              </Button>
            </div>
          </CardAction>
        </CardHeader>

        <CardContent className="space-y-4">
          {isBootstrapping && (
            <DataState
              variant="loading"
              title="Preparando recorrências"
              description="Carregando contas, categorias e agenda de recorrências."
            />
          )}

          {!isBootstrapping && bootstrapError && (
            <DataState
              variant="error"
              title="Falha ao inicializar recorrências"
              description={bootstrapError}
              action={
                <Button variant="outline" size="sm" onClick={() => void loadDependencies()}>
                  Tentar novamente
                </Button>
              }
            />
          )}

          {!isBootstrapping && !bootstrapError && isLoadingRecurring && (
            <DataState
              variant="loading"
              title="Carregando recorrências"
              description="Atualizando lista de recorrências registradas."
            />
          )}

          {!isBootstrapping && !bootstrapError && !isLoadingRecurring && recurringError && (
            <DataState
              variant="error"
              title="Falha ao carregar recorrências"
              description={recurringError}
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void loadRecurringTransactions()}
                >
                  Tentar novamente
                </Button>
              }
            />
          )}

          {!isBootstrapping &&
            !bootstrapError &&
            !isLoadingRecurring &&
            !recurringError &&
            recurringTransactions.length === 0 && (
              <DataState
                variant="empty"
                title="Nenhuma recorrência cadastrada"
                description="Crie uma recorrência para automatizar lançamentos periódicos."
                action={
                  <Button
                    onClick={() => {
                      resetCreateForm()
                      setIsCreateDialogOpen(true)
                    }}
                    disabled={!hasWorkspace}
                  >
                    Nova recorrência
                  </Button>
                }
              />
            )}

          {!isBootstrapping &&
            !bootstrapError &&
            !isLoadingRecurring &&
            !recurringError &&
            recurringTransactions.length > 0 && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Conta</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Frequência</TableHead>
                    <TableHead>Próxima execução</TableHead>
                    <TableHead>Ativa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recurringTransactions.map((recurringTransaction) => {
                    const isIncome = recurringTransaction.type === 1
                    const accountName =
                      accountNameById.get(recurringTransaction.accountId) ?? "Conta"
                    const categoryName = recurringTransaction.categoryId
                      ? (categoryNameById.get(recurringTransaction.categoryId) ?? "Categoria")
                      : null

                    return (
                      <TableRow key={recurringTransaction.id}>
                        <TableCell>{recurringTransaction.description}</TableCell>
                        <TableCell>{accountName}</TableCell>
                        <TableCell>
                          {categoryName ? (
                            categoryName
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
                          {formatCents(recurringTransaction.amountCents, workspaceCurrency)}
                        </TableCell>
                        <TableCell>
                          {formatFrequency(
                            recurringTransaction.frequency,
                            recurringTransaction.interval
                          )}
                        </TableCell>
                        <TableCell>{formatDate(recurringTransaction.nextRunOn)}</TableCell>
                        <TableCell>
                          <Badge variant={recurringTransaction.isActive ? "success" : "outline"}>
                            {recurringTransaction.isActive ? "Ativo" : "Inativo"}
                          </Badge>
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
        open={isRunDialogOpen}
        onOpenChange={(open) => {
          setIsRunDialogOpen(open)

          if (!open) {
            setRunError(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Executar recorrências</DialogTitle>
            <DialogDescription>
              Gere lançamentos pendentes até a data escolhida.
            </DialogDescription>
          </DialogHeader>

          {isRunDialogOpen && (
            <div className="space-y-4">
              {runError && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
                >
                  {runError}
                </p>
              )}

              <div className="space-y-2">
                <p className="text-sm font-medium">Gerar até</p>
                <Input
                  type="date"
                  value={runUntil}
                  onChange={(event) => setRunUntil(event.target.value)}
                />
              </div>

              <Button
                type="button"
                className="w-full"
                onClick={() => void handleRunRecurringTransactions()}
                disabled={isRunning}
              >
                {isRunning ? "Executando..." : "Confirmar execução"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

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
            <DialogTitle>Nova recorrência</DialogTitle>
            <DialogDescription>Preencha os dados para criar a recorrência.</DialogDescription>
          </DialogHeader>

          {isCreateDialogOpen && (
            <form onSubmit={onSubmitCreateRecurringTransaction} className="space-y-5">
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
                <p className="text-sm font-medium">Descrição</p>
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

              <div className="space-y-2">
                <p className="text-sm font-medium">Data de início</p>
                <Input type="date" {...register("startDate")} />
                {errors.startDate?.message && (
                  <p className="text-sm text-destructive">{errors.startDate.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Data de fim (opcional)</p>
                <Input type="date" {...register("endDate")} />
                {errors.endDate?.message && (
                  <p className="text-sm text-destructive">{errors.endDate.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Frequência</p>
                <Controller
                  control={control}
                  name="frequency"
                  render={({ field }) => (
                    <Select
                      value={String(field.value)}
                      onValueChange={(value) => field.onChange(Number(value) as Frequency)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecione a frequência">
                          {(value) => {
                            if (!value) {
                              return "Selecione a frequência"
                            }

                            return value === "1" ? "Mensal" : "Semanal"
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Mensal</SelectItem>
                        <SelectItem value="2">Semanal</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.frequency?.message && (
                  <p className="text-sm text-destructive">{errors.frequency.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Intervalo</p>
                <Input
                  type="number"
                  min={1}
                  step={1}
                  {...register("interval", { valueAsNumber: true })}
                />
                {errors.interval?.message && (
                  <p className="text-sm text-destructive">{errors.interval.message}</p>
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
