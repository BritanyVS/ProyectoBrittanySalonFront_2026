import { Category, CreateCategoryRequest, UpdateCategoryRequest, CategoryResponse } from '@/models/Category';
import { apiFetch } from '@/utils/apiFetch';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://localhost:5001/api';

export class CategoryService {

  static async getAllCategories(onlyActive: boolean = true): Promise<Category[]> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/categories?onlyActive=${onlyActive}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      
      if (!response.ok) {
        throw new Error('Error al obtener categorías');
      }
      
      const data = await response.json();
      
      const categories: Category[] = Array.isArray(data) ? data : (Array.isArray(data.data) ? data.data : []);
      
      return categories;
    } catch (error) {
      console.error('Error en getAllCategories:', error);
      throw error;
    }
  }

  static async getCategoryById(categoryId: number): Promise<Category> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/categories/${categoryId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al obtener categoría');
      }

      const category = await response.json();
      return category as Category;
    } catch (error) {
      console.error('Error en getCategoryById:', error);
      throw error;
    }
  }

  static async createCategory(category: CreateCategoryRequest): Promise<Category> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(category),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al crear categoría');
      }

      const result = await response.json();
      return result.data as Category;
    } catch (error) {
      console.error('Error en createCategory:', error);
      throw error;
    }
  }

  static async updateCategory(categoryId: number, category: UpdateCategoryRequest): Promise<Category> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/categories/${categoryId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(category),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al actualizar categoría');
      }

      const result = await response.json();
      return result.data as Category;
    } catch (error) {
      console.error('Error en updateCategory:', error);
      throw error;
    }
  }

  static async deactivateCategory(categoryId: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/categories/${categoryId}/deactivate`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        let errorMessage = 'Error al desactivar categoría';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorData.title || errorMessage;
        } catch {
          // Si no se puede parsear el JSON, usar mensaje genérico
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('Error en deactivateCategory:', error);
      throw error;
    }
  }

  static async reactivateCategory(categoryId: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/categories/${categoryId}/reactivate`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        let errorMessage = 'Error al reactivar categoría';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorData.title || errorMessage;
        } catch {
          // Si no se puede parsear el JSON, usar mensaje genérico
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('Error en reactivateCategory:', error);
      throw error;
    }
  }
}
