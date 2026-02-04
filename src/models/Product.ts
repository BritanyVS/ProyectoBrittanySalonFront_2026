export interface Product {
  productId?: number;
  productName: string;
  productDescription?: string;
  price: number;
  imageUrl?: string;
  expirationDate?: string;
  isActive?: boolean;
}

export interface CreateProductRequest {
  productName: string;
  productDescription?: string;
  price: number;
  image?: File;
  expirationDate?: string;
}

export interface UpdateProductRequest {
  productName: string;
  productDescription?: string;
  price: number;
  image?: File;
  expirationDate?: string;
  isActive?: boolean;
}

export interface ProductResponse {
  success: boolean;
  message: string;
  data?: Product | Product[];
}
