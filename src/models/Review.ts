export interface Review {
  reviewId: number;
  comment?: string | null;
  rating: number;
  imageUrl?: string | null;
  response?: string | null;
  reviewDate: string; // ISO string
  clientId: number;
  employeeId?: number | null;
  clientName?: string | null;
  employeeName?: string | null;
  clientImageUrl?: string | null;
  employeeImageUrl?: string | null;
}

export interface ReviewCreateDto {
  comment?: string | null;
  rating: number;
  clientId: number;
  employeeId?: number;
}

export interface ReviewResponseDto {
  employeeId: number;
  response: string;
}

export interface ReviewClientUpdateDto {
  comment?: string | null;
  rating?: number | null;
}

export interface ReviewUpdateDto {
  comment?: string | null;
  rating?: number | null;
  response?: string | null;
}

export type ReviewsList = Review[];
