import apiClient from "@/api/client"
import type { CategoryResponse, CreateCategoryRequest } from "@/types/category"

export async function getCategories(slug: string): Promise<CategoryResponse[]> {
  const res = await apiClient.get<CategoryResponse[]>(
    `/api/proxy/workspaces/${slug}/categories`
  )
  return res.data
}

export async function createCategory(
  slug: string,
  data: CreateCategoryRequest
): Promise<CategoryResponse> {
  const res = await apiClient.post<CategoryResponse>(
    `/api/proxy/workspaces/${slug}/categories`,
    data
  )
  return res.data
}