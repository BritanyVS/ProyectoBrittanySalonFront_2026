import { Review, ReviewsList, ReviewCreateDto, ReviewClientUpdateDto, ReviewResponseDto, ReviewUpdateDto } from "../models/Review";
import { apiFetch } from '@/utils/apiFetch';

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

async function handleResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  const content = text ? JSON.parse(text) : null;
  if (!res.ok) {
    // try to surface structured errors, otherwise provide status text
    throw content || { message: res.statusText || "Request failed" };
  }
  // Normalize reviewDate fields to ISO string when present
  const normalizeDates = (obj: any) => {
    if (!obj || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) {
      return obj.map(item => normalizeDates(item));
    }
    const copy: any = { ...obj };
    for (const key of Object.keys(copy)) {
      const val = copy[key];
      if (key.toLowerCase().includes('reviewdate') && val) {
        try {
          copy[key] = new Date(val).toISOString();
        } catch (_e) {
          // leave as-is
        }
      } else if (typeof val === 'object') {
        copy[key] = normalizeDates(val);
      }
    }
    return copy;
  };

  return normalizeDates(content) as T;
}

const reviewService = {
  async getAll(): Promise<ReviewsList> {
    const res = await apiFetch(`${API_BASE}/Reviews`, { method: "GET" });
    return handleResponse<ReviewsList>(res);
  },

  async getByClient(clientId: number): Promise<ReviewsList> {
    const res = await apiFetch(`${API_BASE}/Reviews/by-client/${clientId}`, { method: "GET" });
    return handleResponse<ReviewsList>(res);
  },

  async getByClientAndReview(clientId: number, reviewId: number): Promise<Review> {
    const res = await apiFetch(`${API_BASE}/Reviews/by-client/${clientId}/review/${reviewId}`, { method: "GET" });
    return handleResponse<Review>(res);
  },

  async create(dto: ReviewCreateDto): Promise<Review> {
    const res = await apiFetch(`${API_BASE}/Reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dto),
    });
    return handleResponse<Review>(res);
  },

  async updateClient(reviewId: number, clientId: number, dto: ReviewClientUpdateDto): Promise<void> {
    const res = await apiFetch(`${API_BASE}/Reviews/${reviewId}/client-update?clientId=${clientId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dto),
    });
    return handleResponse<void>(res);
  },

  async employeeUpdate(reviewId: number, dto: ReviewUpdateDto): Promise<void> {
    const res = await apiFetch(`${API_BASE}/Reviews/${reviewId}/employee-update`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dto),
    });
    return handleResponse<void>(res);
  },

  async addResponse(reviewId: number, dto: ReviewResponseDto): Promise<Review> {
    const res = await apiFetch(`${API_BASE}/Reviews/${reviewId}/response`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dto),
    });
    return handleResponse<Review>(res);
  },

  async deleteResponse(reviewId: number): Promise<void> {
    const res = await apiFetch(`${API_BASE}/Reviews/${reviewId}/response`, { method: "DELETE" });
    return handleResponse<void>(res);
  },

  async delete(reviewId: number, clientId: number): Promise<void> {
    const res = await apiFetch(`${API_BASE}/Reviews/${reviewId}?clientId=${clientId}`, { method: "DELETE" });
    return handleResponse<void>(res);
  },
};

export default reviewService;
