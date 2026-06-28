export type TransactionType = 1 | 2

export interface TransactionResponse {
  id: string
  accountId: string
  categoryId: string | null
  date: string
  description: string
  type: TransactionType
  amountCents: number
  createdAt: string
}

export interface CreateTransactionRequest {
  accountId: string
  categoryId?: string | null
  date: string
  description: string
  type: TransactionType
  amountCents: number
}

export interface TransactionFilters {
  from?: string
  to?: string
  accountId?: string
  categoryId?: string
  type?: TransactionType
}