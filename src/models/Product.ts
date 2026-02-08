export interface Product {
  productId?: number;
  productName: string;
  productDescription?: string;
  price: number;
  imageUrl?: string;
  expirationDate?: string;
  isActive?: boolean;
  categoryId?: number;
  categoryName?: string;
}

export interface CreateProductRequest {
  productName: string;
  productDescription?: string;
  price: number;
  image?: File;
  expirationDate?: string;
  categoryId?: number;
}

export interface UpdateProductRequest {
  productName: string;
  productDescription?: string;
  price: number;
  image?: File;
  expirationDate?: string;
  isActive?: boolean;
  categoryId?: number;
}

export interface ProductResponse {
  success: boolean;
  message: string;
  data?: Product | Product[];
}
