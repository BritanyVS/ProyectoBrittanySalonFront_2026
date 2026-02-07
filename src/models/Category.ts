export interface Category {
  categoryId?: number;
  categoryName: string;
  categoryDescription?: string;
  isActive?: boolean;
}

export interface CreateCategoryRequest {
  categoryName: string;
  categoryDescription?: string;
}

export interface UpdateCategoryRequest {
  categoryName: string;
  categoryDescription?: string;
  isActive?: boolean;
}

export interface CategoryResponse {
  success: boolean;
  message: string;
  data?: Category | Category[];
}
