import { Product, CreateProductRequest, UpdateProductRequest, ProductResponse } from '@/models/Product';
import { apiFetch } from '@/utils/apiFetch';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://localhost:5001/api';
const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'https://localhost:5001';

export class ProductService {

  static async getAllProducts(onlyActive: boolean = true): Promise<Product[]> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/products?onlyActive=${onlyActive}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Error al obtener productos');
      }
      
      const data = await response.json();
      
      let products: Product[] = Array.isArray(data) ? data : (Array.isArray(data.data) ? data.data : []);
      
      products = products.map(product => ({
        ...product,
        imageUrl: product.imageUrl ? `${BACKEND_URL}${product.imageUrl}` : undefined
      }));
      
      return products;
    } catch (error) {
      throw error;
    }
  }

  static async getProducts(): Promise<Product[]> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/products`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Error al obtener productos');
      }
      
      const data = await response.json();
      
      let products: Product[] = Array.isArray(data) ? data : (Array.isArray(data.data) ? data.data : []);
      
      products = products.map(product => ({
        ...product,
        imageUrl: product.imageUrl ? `${BACKEND_URL}${product.imageUrl}` : undefined
      }));
      
      return products;
    } catch (error) {
      throw error;
    }
  }

  

  static async getProductById(productId: number): Promise<Product> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/products/${productId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Error al obtener producto');
      }

      const product = await response.json();
      
      if (product.imageUrl) {
        product.imageUrl = `${BACKEND_URL}${product.imageUrl}`;
      }
      
      return product as Product;
    } catch (error) {
      throw error;
    }
  }

  static async createProduct(product: CreateProductRequest): Promise<Product> {
    try {
      const formData = new FormData();
      formData.append('productName', product.productName);
      formData.append('price', product.price.toString());
      
      if (product.productDescription) {
        formData.append('productDescription', product.productDescription);
      }
      
      if (product.expirationDate) {
        formData.append('expirationDate', product.expirationDate);
      }
      
      if (product.categoryId) {
        formData.append('categoryId', product.categoryId.toString());
      }
      
      if (product.image) {
        formData.append('image', product.image);
      }

      const response = await apiFetch(`${API_BASE_URL}/products`, {
        method: 'POST',
        headers: {
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al crear producto');
      }

      const result = await response.json();
      return result.data as Product;
    } catch (error) {
      throw error;
    }
  }

  static async updateProduct(productId: number, product: UpdateProductRequest): Promise<Product> {
    try {
      const formData = new FormData();
      formData.append('productName', product.productName);
      formData.append('price', product.price.toString());
      
      if (product.productDescription) {
        formData.append('productDescription', product.productDescription);
      }
      
      if (product.expirationDate) {
        formData.append('expirationDate', product.expirationDate);
      }
      
      if (product.categoryId) {
        formData.append('categoryId', product.categoryId.toString());
      }
      
      if (product.isActive !== undefined) {
        formData.append('isActive', product.isActive.toString());
      }
      
      if (product.image) {
        formData.append('image', product.image);
      }

      const response = await apiFetch(`${API_BASE_URL}/products/${productId}`, {
        method: 'PUT',
        headers: {
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al actualizar producto');
      }

      const result = await response.json();
      return result.data as Product;
    } catch (error) {
      throw error;
    }
  }

  static async deactivateProduct(productId: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/products/${productId}/deactivate`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        let errorMessage = 'Error al desactivar producto';
        
        try {
          const responseText = await response.text();
          
          try {
            const errorData = JSON.parse(responseText);
            errorMessage = errorData.message || errorData.title || errorData.error || errorData.Message || errorData;
          } catch {
            errorMessage = responseText;
          }
          
          const lowerMessage = errorMessage.toLowerCase();
          if (lowerMessage.includes('cita') || lowerMessage.includes('appointment') || lowerMessage.includes('asociado')) {
           
            errorMessage = 'No se puede desactivar el producto porque esta asociado a una o mas citas. Debe completar o cancelar las citas relacionadas antes de desactivarlo.';
          }
        } catch (parseError) {

          errorMessage = 'No se puede desactivar el producto porque esta asociado a citas. Debe completar o cancelar las citas relacionadas antes de desactivarlo.';
        }
        
        throw new Error(errorMessage);
      }
    } catch (error) {
      throw error;
    }
  }

  static async reactivateProduct(productId: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/products/${productId}/reactivate`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        let errorMessage = 'Error al reactivar producto';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorData.title || errorMessage;
        } catch {
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      throw error;
    }
  }
}
