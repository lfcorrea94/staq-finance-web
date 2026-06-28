import apiClient from "@/api/client"
import type {
  CreateTransactionRequest,
  TransactionFilters,
  TransactionResponse,
} from "@/types/transaction"

export async function getTransactions(
  slug: string,
  filters?: TransactionFilters
): Promise<TransactionResponse[]> {
  const params: Record<string, string | number> = {}

  if (filters?.from) params.from = filters.from
  if (filters?.to) params.to = filters.to
  if (filters?.accountId) params.accountId = filters.accountId
  if (filters?.categoryId) params.categoryId = filters.categoryId
  if (filters?.type) params.type = filters.type

  const res = await apiClient.get<TransactionResponse[]>(
    `/api/proxy/workspaces/${slug}/transactions`,
    { params }
  )

  return res.data
}

export async function createTransaction(
  slug: string,
  data: CreateTransactionRequest
): Promise<TransactionResponse> {
  const res = await apiClient.post<TransactionResponse>(
    `/api/proxy/workspaces/${slug}/transactions`,
    data
  )

  return res.data
}