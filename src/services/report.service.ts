import { apiFetch } from '@/utils/apiFetch';
import type { TopClient } from "@/models/reports/TopClient";
import type { TopProduct } from "@/models/reports/TopProduct";
import type { DailyPayment } from "@/models/reports/DailyPayment";
import type { DailyTotal } from "@/models/reports/DailyTotal";
import type { MonthlyRevenue } from "@/models/reports/MonthlyRevenue";
import type { BusinessSummary } from "@/models/reports/BusinessSummary";
import type { TopService } from "@/models/reports/TopService";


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

  const res = await apiFetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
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

// Helpers para query params (date/year)
function toQuery(params: Record<string, string | number | undefined>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && `${v}`.length > 0) sp.set(k, String(v));
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const ReportService = {
  // GET /api/Reports/top-5-loyal-clients
  getTop5LoyalClients(): Promise<TopClient[]> {
    return request<TopClient[]>("/Reports/top-5-loyal-clients", { method: "GET" });
  },

  // GET /api/Reports/top-selling-products
  getTopSellingProducts(): Promise<TopProduct[]> {
    return request<TopProduct[]>("/Reports/top-selling-products", { method: "GET" });
  },

  // GET /api/Reports/daily-payments?date=YYYY-MM-DD (opcional)
  getDailyPayments(date?: string): Promise<DailyPayment[]> {
    const qs = toQuery({ date });
    return request<DailyPayment[]>(`/Reports/daily-payments${qs}`, { method: "GET" });
  },

  // GET /api/Reports/daily-total?date=YYYY-MM-DD (opcional)
  getDailyTotal(date?: string): Promise<DailyTotal> {
    const qs = toQuery({ date });
    return request<DailyTotal>(`/Reports/daily-total${qs}`, { method: "GET" });
  },

  // GET /api/Reports/monthly-revenue?year=2026 (opcional)
  getMonthlyRevenue(year?: number): Promise<MonthlyRevenue[]> {
    const qs = toQuery({ year });
    return request<MonthlyRevenue[]>(`/Reports/monthly-revenue${qs}`, { method: "GET" });
  },

  // GET api/Reports/business-summary
  getBusinessSummary(): Promise<BusinessSummary> {
    return request<BusinessSummary>("/Reports/business-summary", { method: "GET" });
  },
  // GET /api/Reports/top-services?top=5&orderBy=appointments|revenue&year=2026 (opcional)
  getTopServices(params?: {
    top?: number;
    orderBy?: "appointments" | "revenue";
    year?: number;
  }): Promise<TopService[]> {
    const qs = toQuery({
      top: params?.top,
      orderBy: params?.orderBy,
      year: params?.year,
    });

    return request<TopService[]>(`/Reports/top-services${qs}`, { method: "GET" });
  },
};

export { HttpError };