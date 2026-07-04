import type { TransactionType } from "@/types/transaction"

export type Frequency = 1 | 2

export interface RecurringTransactionResponse {
  id: string
  accountId: string
  categoryId: string | null
  description: string
  type: TransactionType
  amountCents: number
  startDate: string
  endDate: string | null
  frequency: Frequency
  interval: number
  nextRunOn: string
  isActive: boolean
  createdAt: string
}

export interface CreateRecurringTransactionRequest {
  accountId: string
  categoryId?: string | null
  description: string
  type: TransactionType
  amountCents: number
  startDate: string
  endDate?: string | null
  frequency: Frequency
  interval: number
}

export interface RunRecurringTransactionsResponse {
  generatedCount: number
}
