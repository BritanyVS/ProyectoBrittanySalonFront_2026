"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import type { MonthlyRevenue } from "@/models/reports/MonthlyRevenue";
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

function currentYearCR() {
  const y = new Date().getFullYear();
  return Number.isFinite(y) ? y : 2026;
}

type ChartRow = {
  key: string; // unique
  month: number;
  monthName: string;
  totalAmount: number;
  totalPayments: number;
  averagePayment: number;
};

export default function MonthlyRevenueChart() {
  const [year, setYear] = useState<number>(currentYearCR());
  const [data, setData] = useState<MonthlyRevenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (y?: number) => {
    try {
      setLoading(true);
      setError(null);

      const res = await ReportService.getMonthlyRevenue(y);

      // Mapeo defensivo por si backend manda strings/nulos
      const mapped = (res as any[]).map((x) => ({
        year: Number(x.year ?? y ?? currentYearCR()),
        month: Number(x.month ?? 0),
        monthName: String(x.monthName ?? ""),
        totalPayments: Number(x.totalPayments ?? 0),
        totalAmount: Number(x.totalAmount ?? 0),
        averagePayment: Number(x.averagePayment ?? 0),
      })) as MonthlyRevenue[];

      setData(mapped);
    } catch (e: any) {
      setError(e instanceof HttpError ? e.message : "No se pudo cargar ingresos mensuales.");
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(year);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chartData: ChartRow[] = useMemo(() => {
    // si backend no trae todos los meses, los ordenamos por month
    return data
      .slice()
      .sort((a, b) => a.month - b.month)
      .map((m) => ({
        key: `${m.year}-${m.month}`,
        month: m.month,
        monthName: m.monthName?.trim() ? m.monthName : `Mes ${m.month}`,
        totalAmount: m.totalAmount ?? 0,
        totalPayments: m.totalPayments ?? 0,
        averagePayment: m.averagePayment ?? 0,
      }));
  }, [data]);

  const totalYear = useMemo(
    () => chartData.reduce((acc, r) => acc + (r.totalAmount || 0), 0),
    [chartData]
  );

  const maxAmount = useMemo(
    () => Math.max(0, ...chartData.map((r) => r.totalAmount || 0)),
    [chartData]
  );

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {/* Filtros */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
          <div style={{ display: "grid", gap: 6 }}>
            <label style={{ fontSize: 12, opacity: 0.75 }}>Año</label>
            <input
              type="number"
              className="form-control"
              value={year}
              min={2000}
              max={2100}
              onChange={(e) => setYear(Number(e.target.value))}
              style={{ width: 140 }}
            />
          </div>

          <button
            className="btn btn-dark"
            onClick={() => load(year)}
            disabled={loading}
            style={{ height: 38 }}
          >
            Aplicar
          </button>

          <button
            className="btn btn-outline-secondary"
            onClick={() => {
              const y = currentYearCR();
              setYear(y);
              load(y);
            }}
            disabled={loading}
            style={{ height: 38 }}
          >
            Año actual
          </button>
        </div>

        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 12, opacity: 0.75 }}>Total {year}</div>
          <div style={{ fontWeight: 950, color: "#6b4423" }}>{formatCRC(totalYear)}</div>
        </div>
      </div>

      {/* Chart */}
      <div
        style={{
          border: "1px solid #f1f1f1",
          borderRadius: 14,
          padding: 12,
          background: "white",
        }}
      >
        {loading && <div style={{ padding: 8 }}>Cargando...</div>}
        {error && <div style={{ padding: 8, color: "crimson", fontWeight: 700 }}>{error}</div>}

        {!loading && !error && chartData.length === 0 && (
          <div style={{ padding: 8, opacity: 0.75 }}>No hay datos para mostrar.</div>
        )}

        {!loading && !error && chartData.length > 0 && (
          <div style={{ width: "100%", height: 320, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="monthName"
                  tick={{ fontSize: 12 }}
                  interval={0}
                  angle={-20}
                  height={50}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  width={80}
                  domain={[0, Math.ceil(maxAmount * 1.15)]}
                  tickFormatter={(v) => {
                    // abreviado
                    if (v >= 1_000_000) return `${Math.round(v / 1_000_000)}M`;
                    if (v >= 1_000) return `${Math.round(v / 1_000)}k`;
                    return String(v);
                  }}
                />

                <Tooltip
                  formatter={(value: any, name: any, props: any) => {
                    const row = props?.payload as ChartRow;
                    if (name === "totalAmount") return [formatCRC(Number(value || 0)), "Ingresos"];
                    if (name === "totalPayments") return [String(value || 0), "Pagos"];
                    if (name === "averagePayment") return [formatCRC(Number(value || 0)), "Promedio"];
                    return [String(value), name];
                  }}
                  labelFormatter={(label) => `Mes: ${label}`}
                />

                {/* Área Ingresos */}
                <Area
                  type="monotone"
                  dataKey="totalAmount"
                  stroke="#6b4423"
                  fill="#6b4423"
                  fillOpacity={0.12}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Mini resumen debajo (opcional) */}
      {!loading && !error && chartData.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 10 }}>
          <div style={{ background: "white", border: "1px solid #f1f1f1", borderRadius: 12, padding: 12 }}>
            <div style={{ fontSize: 12, opacity: 0.7 }}>Mes más alto</div>
            <div style={{ fontWeight: 900, color: "#2c1810" }}>
              {chartData.slice().sort((a, b) => b.totalAmount - a.totalAmount)[0].monthName}
            </div>
          </div>
          <div style={{ background: "white", border: "1px solid #f1f1f1", borderRadius: 12, padding: 12 }}>
            <div style={{ fontSize: 12, opacity: 0.7 }}>Ingresos totales</div>
            <div style={{ fontWeight: 950, color: "#6b4423" }}>{formatCRC(totalYear)}</div>
          </div>
          <div style={{ background: "white", border: "1px solid #f1f1f1", borderRadius: 12, padding: 12 }}>
            <div style={{ fontSize: 12, opacity: 0.7 }}>Promedio mensual</div>
            <div style={{ fontWeight: 900, color: "#2c1810" }}>
              {formatCRC(totalYear / Math.max(1, chartData.length))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}