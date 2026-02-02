export interface Product {
  productId: number;
  productName: string;
  productDescription: string;
  price: number;
  imageUrl: string;
  expirationDate?: string;
  isActive: boolean;
}
