export interface CategoryResponse {
  id: string
  name: string
  createdAt: string
}

export interface CreateCategoryRequest {
  name: string
}