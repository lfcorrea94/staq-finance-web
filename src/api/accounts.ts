import apiClient from "@/api/client"
import type { AccountResponse, CreateAccountRequest } from "@/types/account"

export async function getAccounts(slug: string): Promise<AccountResponse[]> {
  const res = await apiClient.get<AccountResponse[]>(
    `/api/proxy/workspaces/${slug}/accounts`
  )
  return res.data
}

export async function createAccount(
  slug: string,
  data: CreateAccountRequest
): Promise<AccountResponse> {
  const res = await apiClient.post<AccountResponse>(
    `/api/proxy/workspaces/${slug}/accounts`,
    data
  )
  return res.data
}