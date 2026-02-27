import type { Inventory, InventoryCreateDto, InventoryUpdateDto } from "@/models/Inventory";
import { apiFetch } from '@/utils/apiFetch';

type ApiErrorBody =
  | { message?: string }
  | Record<string, string[] | string>
  | string
  | null;

class HttpError extends Error {
  status: number;
  body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody, message?: string) {
    super(message ?? "Request failed");
    this.status = status;
    this.body = body;
  }
}

type ApiMessageResponse = { message: string };

function getBaseUrl() {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) {
    throw new Error("Falta NEXT_PUBLIC_API_URL en tu .env (ej: https://localhost:7227/api)");
  }
  return baseUrl.replace(/\/$/, "");
}

async function parseJsonSafe(res: Response) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getBaseUrl()}${path}`;

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const res = await apiFetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await parseJsonSafe(res);

    const msg =
      (typeof body === "object" && body && "message" in body && (body as any).message) ||
      (typeof body === "string" ? body : undefined) ||
      `Error HTTP ${res.status}`;

    throw new HttpError(res.status, body, msg);
  }

  return (await parseJsonSafe(res)) as T;
}

export const InventoryService = {
  // GET /api/Inventories
  getAll(): Promise<Inventory[]> {
    return request<Inventory[]>("/Inventories", { method: "GET" });
  },

  // GET /api/Inventories/active
  getAllActive(): Promise<Inventory[]> {
    return request<Inventory[]>("/Inventories/active", { method: "GET" });
  },

  // GET /api/Inventories/{id}
  getById(id: number): Promise<Inventory> {
    return request<Inventory>(`/Inventories/${id}`, { method: "GET" });
  },

  // GET /api/Inventories/product/{productId}
  getByProductId(productId: number): Promise<Inventory> {
    return request<Inventory>(`/Inventories/product/${productId}`, { method: "GET" });
  },

  // POST /api/Inventories
  create(dto: InventoryCreateDto): Promise<Inventory> {
    return request<Inventory>("/Inventories", {
      method: "POST",
      body: JSON.stringify(dto),
    });
  },

  // PUT /api/Inventories/{id}
  // Backend retorna { message: "Inventario actualizado exitosamente." }
  update(id: number, dto: InventoryUpdateDto): Promise<ApiMessageResponse> {
    return request<ApiMessageResponse>(`/Inventories/${id}`, {
      method: "PUT",
      body: JSON.stringify(dto),
    });
  },

  // DELETE /api/Inventories/{id}
  // Backend retorna { message: "Inventario eliminado exitosamente." }
  delete(id: number): Promise<ApiMessageResponse> {
    return request<ApiMessageResponse>(`/Inventories/${id}`, {
      method: "DELETE",
    });
  },

  // PUT /api/Inventories/{id}/reactivate
  // Backend retorna { message: "Inventario reactivado exitosamente." }
  reactivate(id: number): Promise<ApiMessageResponse> {
    return request<ApiMessageResponse>(`/Inventories/${id}/reactivate`, {
      method: "PUT",
    });
  },
};



export { HttpError };
export type { ApiMessageResponse };
