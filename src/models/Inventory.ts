export interface Inventory {
  inventoryId: number;
  productId: number;

  quantity: number;
  minimumStock: number;
  maximumStock: number;

  location?: string | null;
  notes?: string | null;

  lastUpdatedAt: string;
  isActive: boolean;
}

export interface InventoryCreateDto {
  productId: number;

  quantity: number;
  minimumStock: number;
  maximumStock: number;

  location?: string | null;
  notes?: string | null;

  lastUpdatedAt?: string; 
}


export interface InventoryUpdateDto {
  quantity: number;
  minimumStock: number;
  maximumStock: number;

  location?: string | null;
  notes?: string | null;

  lastUpdatedAt?: string;

  isActive?: boolean;
}
