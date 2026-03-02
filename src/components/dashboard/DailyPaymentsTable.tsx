"use client";

import { useEffect, useMemo, useState } from "react";
import type { DailyPayment } from "@/models/reports/DailyPayment";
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

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;

  return d.toLocaleDateString("es-CR", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

function statusStyles(status: string) {
  const s = (status || "").toLowerCase();
  if (s.includes("completed") || s.includes("complet") || s.includes("pag")) {
    return {
      bg: "#e8f5e9",
      fg: "#1b5e20",
      bd: "#c8e6c9",
      label: status || "Completado",
    };
  }
  if (s.includes("pending") || s.includes("pend")) {
    return {
      bg: "#fff8e1",
      fg: "#8d6e63",
      bd: "#ffe0b2",
      label: status || "Pendiente",
    };
  }
  if (s.includes("cancel") || s.includes("rechaz") || s.includes("fail")) {
    return {
      bg: "#ffebee",
      fg: "#b71c1c",
      bd: "#ffcdd2",
      label: status || "Cancelado",
    };
  }
  return { bg: "#eef2ff", fg: "#1e3a8a", bd: "#c7d2fe", label: status || "Estado" };
}

function toYmdLocal(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function DailyPaymentsTable() {
  const [date, setDate] = useState<string>("");
  const [data, setData] = useState<DailyPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const todayYmd = useMemo(() => toYmdLocal(new Date()), []);

  const total = useMemo(
    () => data.reduce((acc, p) => acc + (Number(p.amount) || 0), 0),
    [data]
  );

  const load = async (picked?: string) => {
    try {
      setLoading(true);
      setError(null);

      const safePicked = picked && picked > todayYmd ? todayYmd : picked;
      const res = await ReportService.getDailyPayments(safePicked || undefined);
      setData(res);
    } catch (e: any) {
      setError(e instanceof HttpError ? e.message : "No se pudieron cargar los pagos del día.");
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onApplyDate = () => {
    if (date && date > todayYmd) {
      setDate(todayYmd);
      load(todayYmd);
      return;
    }
    load(date || undefined);
  };

  const onReset = () => {
    setDate("");
    load(undefined);
  };

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          alignItems: "end",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
          <div style={{ display: "grid", gap: 6 }}>
            <label style={{ fontSize: 12, opacity: 0.75 }}>Fecha</label>
            <input
              type="date"
              value={date}
              max={todayYmd}
              onChange={(e) => {
                const v = e.target.value;
                setDate(v && v > todayYmd ? todayYmd : v);
              }}
              className="form-control"
              style={{ minWidth: 180 }}
            />
          </div>

          <button className="btn btn-dark" onClick={onApplyDate} disabled={loading} style={{ height: 38 }}>
            Aplicar
          </button>

          <button className="btn btn-outline-secondary" onClick={onReset} disabled={loading} style={{ height: 38 }}>
            Hoy
          </button>
        </div>

        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 12, opacity: 0.75 }}>Total</div>
          <div style={{ fontWeight: 900, fontSize: 20, color: "#6b4423" }}>{formatCRC(total)}</div>
        </div>
      </div>

      {loading && <div style={{ padding: 8 }}>Cargando...</div>}
      {error && <div style={{ padding: 8, color: "crimson" }}>{error}</div>}

      {!loading && !error && data.length === 0 && (
        <div style={{ padding: 8, opacity: 0.75 }}>No hay pagos para esa fecha.</div>
      )}

      {!loading && !error && data.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table className="table table-hover align-middle" style={{ background: "white" }}>
            <thead>
              <tr>
                <th>#</th>
                <th>Cliente</th>
                <th>Monto</th>
                <th>Fecha</th>
                <th>Método</th>
                <th>Estado</th>
                <th>Cita</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => {
                const st = statusStyles(p.paymentStatus);
                return (
                  <tr key={p.paymentId}>
                    <td style={{ fontWeight: 800 }}>{p.paymentId}</td>
                    <td>
                      <div style={{ fontWeight: 800, color: "#2c1810" }}>{p.clientName}</div>
                    </td>
                    <td style={{ fontWeight: 900, color: "#6b4423" }}>{formatCRC(Number(p.amount) || 0)}</td>
                    <td>{formatDate(p.paymentDate)}</td>
                    <td>{p.paymentMethod}</td>
                    <td>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "6px 10px",
                          borderRadius: 999,
                          background: st.bg,
                          color: st.fg,
                          border: `1px solid ${st.bd}`,
                          fontWeight: 800,
                          fontSize: 12,
                        }}
                      >
                        {st.label}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 800 }}>#{p.appointmentId}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}