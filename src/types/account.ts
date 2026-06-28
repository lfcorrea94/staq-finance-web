export interface AccountResponse {
  id: string
  name: string
  createdAt: string
}

export interface CreateAccountRequest {
  name: string
}