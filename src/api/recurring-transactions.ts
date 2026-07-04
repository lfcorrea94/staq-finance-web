import apiClient from "@/api/client"
import type {
  CreateRecurringTransactionRequest,
  RecurringTransactionResponse,
  RunRecurringTransactionsResponse,
} from "@/types/recurring-transaction"

export async function getRecurringTransactions(
  slug: string
): Promise<RecurringTransactionResponse[]> {
  const res = await apiClient.get<RecurringTransactionResponse[]>(
    `/api/proxy/workspaces/${slug}/recurring-transactions`
  )

  return res.data
}

export async function createRecurringTransaction(
  slug: string,
  data: CreateRecurringTransactionRequest
): Promise<RecurringTransactionResponse> {
  const res = await apiClient.post<RecurringTransactionResponse>(
    `/api/proxy/workspaces/${slug}/recurring-transactions`,
    data
  )

  return res.data
}

export async function runRecurringTransactions(
  slug: string,
  until: string
): Promise<RunRecurringTransactionsResponse> {
  const res = await apiClient.post<RunRecurringTransactionsResponse>(
    `/api/proxy/workspaces/${slug}/recurring-transactions/run`,
    null,
    {
      params: { until },
    }
  )

  return res.data
}
