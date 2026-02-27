"use client";

import { useEffect, useMemo, useState } from "react";
import type { DailyTotal } from "@/models/reports/DailyTotal";
import { ReportService, HttpError } from "@/services/report.service";

function formatCRC(amount: number) {
  try {
    return new Intl.NumberFormat("es-CR", {
      style: "currency",
      currency: "CRC",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `₡ ${amount}`;
  }
}

function formatDateOnly(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("es-CR", { year: "numeric", month: "2-digit", day: "2-digit" });
}

export default function DailyTotalCard() {
  const [date, setDate] = useState<string>(""); // YYYY-MM-DD
  const [data, setData] = useState<DailyTotal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const titleDate = useMemo(() => {
    if (data?.date) return formatDateOnly(data.date);
    return date || "Hoy";
  }, [data?.date, date]);

  const load = async (picked?: string) => {
    try {
      setLoading(true);
      setError(null);

      const res = await ReportService.getDailyTotal(picked || undefined);

      // defensivo
      const mapped: DailyTotal = {
        date: res.date,
        totalPayments: Number((res as any).totalPayments ?? 0),
        totalAmount: Number((res as any).totalAmount ?? 0),
      };

      setData(mapped);
    } catch (e: any) {
      // OJO: si el backend devuelve 404 cuando no hay pagos, acá caerá.
      const msg =
        e instanceof HttpError
          ? e.message
          : "No se pudo cargar el total del día.";

      setError(msg);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(); // sin date => hoy
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {/* Filtros */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
          <div style={{ display: "grid", gap: 6 }}>
            <label style={{ fontSize: 12, opacity: 0.75 }}>Fecha</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="form-control"
              style={{ minWidth: 180 }}
            />
          </div>

          <button
            className="btn btn-dark"
            onClick={() => load(date || undefined)}
            disabled={loading}
            style={{ height: 38 }}
          >
            Aplicar
          </button>

          <button
            className="btn btn-outline-secondary"
            onClick={() => {
              setDate("");
              load(undefined);
            }}
            disabled={loading}
            style={{ height: 38 }}
          >
            Hoy
          </button>
        </div>

        <div style={{ textAlign: "right", fontSize: 12, opacity: 0.75 }}>
          {data?.date ? `Mostrando: ${titleDate}` : date ? `Mostrando: ${date}` : "Mostrando: Hoy"}
        </div>
      </div>

      {/* Contenido KPI */}
      {loading && <div style={{ padding: 8 }}>Cargando...</div>}

      {error && (
        <div style={{ padding: 8 }}>
          <div style={{ color: "crimson", fontWeight: 800 }}>{error}</div>
          <div style={{ fontSize: 12, opacity: 0.75 }}>
            Si no hay pagos en esa fecha, es normal que el backend responda “No hay pagos registrados”.
          </div>
        </div>
      )}

      {!loading && !error && data && (
        <div
          style={{
            border: "1px solid #f1f1f1",
            borderRadius: 14,
            padding: 14,
            background: "white",
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Total del día</div>
              <div style={{ fontWeight: 950, fontSize: 26, color: "#6b4423" }}>
                {formatCRC(data.totalAmount)}
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Pagos</div>
              <div style={{ fontWeight: 900, fontSize: 22, color: "#2c1810" }}>
                {data.totalPayments}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <span
              style={{
                display: "inline-block",
                padding: "6px 10px",
                borderRadius: 999,
                background: "#fff8f0",
                border: "1px solid #f3e7dc",
                fontWeight: 800,
                color: "#2c1810",
                fontSize: 12,
              }}
            >
              Fecha: {formatDateOnly(data.date)}
            </span>

            <span style={{ fontSize: 12, opacity: 0.75 }}>
              Promedio por pago:{" "}
              <b>{formatCRC(data.totalPayments > 0 ? data.totalAmount / data.totalPayments : 0)}</b>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}