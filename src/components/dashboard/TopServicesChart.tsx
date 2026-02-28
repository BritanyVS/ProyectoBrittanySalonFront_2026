"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import type { TopService } from "@/models/reports/TopService";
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

function formatHoursMinutes(totalMinutes: number) {
  const m = Math.max(0, Math.round(totalMinutes || 0));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h <= 0) return `${r} min`;
  return `${h}h ${r}m`;
}

type OrderBy = "appointments" | "revenue";

type Row = {
  key: string;
  serviceId: number;
  serviceName: string;
  completedAppointments: number;
  totalRevenue: number;
  totalMinutes: number;
};

// 👇 helper: limita + divide en 2 líneas (sin rotación)
function wrapLabel(input: string, maxLen = 18) {
  const s = (input ?? "").trim();
  if (!s) return ["(Sin nombre)"];

  // recorta para que no sea infinito
  const trimmed = s.length > maxLen * 2 + 3 ? s.slice(0, maxLen * 2 + 3) + "…" : s;

  // intenta cortar por espacio
  if (trimmed.length <= maxLen) return [trimmed];

  const cut = trimmed.lastIndexOf(" ", maxLen);
  const i = cut > 6 ? cut : maxLen;

  const line1 = trimmed.slice(0, i).trim();
  const line2 = trimmed.slice(i).trim();

  // si la segunda línea aún está larga, trunca
  const line2Final = line2.length > maxLen ? line2.slice(0, maxLen - 1) + "…" : line2;

  return [line1, line2Final].filter(Boolean);
}

// 👇 tick personalizado para XAxis con <tspan> (2 líneas) y tooltip nativo
function renderServiceTick(props: any) {
  const { x, y, payload } = props;
  const name: string = payload?.value ?? "";
  const [l1, l2] = wrapLabel(name, 18);

  return (
    <g transform={`translate(${x},${y})`}>
      <title>{name}</title>
      <text
        x={0}
        y={10}
        dy={12}
        textAnchor="middle"
        fill="#2c1810"
        style={{ fontSize: 12 }}
      >
        <tspan x="0" dy="0">
          {l1}
        </tspan>
        {l2 ? (
          <tspan x="0" dy="14">
            {l2}
          </tspan>
        ) : null}
      </text>
    </g>
  );
}

export default function TopServicesChart() {
  const [top, setTop] = useState<number>(5);
  const [orderBy, setOrderBy] = useState<OrderBy>("appointments");
  const [year, setYear] = useState<string>("");
  const [data, setData] = useState<TopService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);

      const y = year?.trim() ? Number(year) : undefined;

      const res = await ReportService.getTopServices({
        top,
        orderBy,
        year: Number.isFinite(y as any) ? (y as number) : undefined,
      });

      setData(res);
    } catch (e: any) {
      setError(e instanceof HttpError ? e.message : "No se pudo cargar el Top de servicios.");
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chartData: Row[] = useMemo(() => {
    return (data ?? []).map((s) => ({
      key: `${s.serviceId}`,
      serviceId: s.serviceId,
      serviceName: s.serviceName?.trim() ? s.serviceName : `Servicio #${s.serviceId}`,
      completedAppointments: Number(s.completedAppointments ?? 0),
      totalRevenue: Number(s.totalRevenue ?? 0),
      totalMinutes: Number(s.totalMinutes ?? 0),
    }));
  }, [data]);

  const maxAppointments = useMemo(
    () => Math.max(0, ...chartData.map((x) => x.completedAppointments)),
    [chartData]
  );

  const maxRevenue = useMemo(
    () => Math.max(0, ...chartData.map((x) => x.totalRevenue)),
    [chartData]
  );

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {/* Controles */}
      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "end",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
          <div style={{ display: "grid", gap: 6 }}>
            <label style={{ fontSize: 12, opacity: 0.75 }}>Top</label>
            <select
              className="form-select"
              value={top}
              onChange={(e) => setTop(Number(e.target.value))}
              style={{ width: 120 }}
            >
              <option value={5}>Top 5</option>
              <option value={10}>Top 10</option>
              <option value={15}>Top 15</option>
            </select>
          </div>

          <div style={{ display: "grid", gap: 6 }}>
            <label style={{ fontSize: 12, opacity: 0.75 }}>Ordenar por</label>
            <select
              className="form-select"
              value={orderBy}
              onChange={(e) => setOrderBy(e.target.value as OrderBy)}
              style={{ width: 190 }}
            >
              <option value="appointments">Citas completadas</option>
              <option value="revenue">Ingresos</option>
            </select>
          </div>

          <div style={{ display: "grid", gap: 6 }}>
            <label style={{ fontSize: 12, opacity: 0.75 }}>Año (opcional)</label>
            <input
              type="number"
              className="form-control"
              placeholder="Ej: 2026"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              style={{ width: 150 }}
              min={2000}
              max={2100}
            />
          </div>

          <button className="btn btn-dark" onClick={load} disabled={loading} style={{ height: 38 }}>
            Aplicar
          </button>

          <button
            className="btn btn-outline-secondary"
            onClick={() => {
              setYear("");
              setTop(5);
              setOrderBy("appointments");
              setTimeout(load, 0);
            }}
            disabled={loading}
            style={{ height: 38 }}
          >
            Reset
          </button>
        </div>

        <div style={{ fontSize: 12, opacity: 0.75, textAlign: "right" }}>
          Barras: citas completadas · Línea: ingresos · Tooltip incluye minutos
        </div>
      </div>

      {loading && <div style={{ padding: 8 }}>Cargando...</div>}
      {error && <div style={{ padding: 8, color: "crimson", fontWeight: 700 }}>{error}</div>}

      {!loading && !error && chartData.length === 0 && (
        <div style={{ padding: 8, opacity: 0.75 }}>No hay datos para mostrar.</div>
      )}

      {!loading && !error && chartData.length > 0 && (
        <div style={{ width: "100%", height: 380, minWidth: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              // 👇 más espacio abajo para 2 líneas
              margin={{ top: 10, right: 24, left: 8, bottom: 80 }}
            >
              <CartesianGrid strokeDasharray="3 3" />

              {/* 👇 XAxis sin rotación, con tick custom en 2 líneas */}
              <XAxis
                dataKey="serviceName"
                interval={0}
                height={70}
                tick={renderServiceTick}
              />

              <YAxis
                yAxisId="left"
                tick={{ fontSize: 12 }}
                width={50}
                allowDecimals={false}
                domain={[0, Math.ceil(maxAppointments * 1.2)]}
              />

              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 12 }}
                width={90}
                domain={[0, Math.ceil(maxRevenue * 1.2)]}
                tickFormatter={(v) => {
                  if (v >= 1_000_000) return `${Math.round(v / 1_000_000)}M`;
                  if (v >= 1_000) return `${Math.round(v / 1_000)}k`;
                  return String(v);
                }}
              />

              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as Row;

                  return (
                    <div
                      style={{
                        background: "white",
                        border: "1px solid #eee",
                        borderRadius: 12,
                        padding: 12,
                        boxShadow: "0 10px 30px rgba(0,0,0,0.12)",
                        maxWidth: 320,
                      }}
                    >
                      <div style={{ fontWeight: 900, color: "#2c1810", marginBottom: 6 }}>
                        {row.serviceName}
                      </div>
                      <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 8 }}>
                        Servicio ID: {row.serviceId}
                      </div>

                      <div style={{ display: "grid", gap: 6, fontSize: 13 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                          <span style={{ opacity: 0.8 }}>Citas completadas</span>
                          <b>{row.completedAppointments}</b>
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                          <span style={{ opacity: 0.8 }}>Ingresos</span>
                          <b>{formatCRC(row.totalRevenue)}</b>
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                          <span style={{ opacity: 0.8 }}>Tiempo total</span>
                          <b>
                            {formatHoursMinutes(row.totalMinutes)} ({row.totalMinutes} min)
                          </b>
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                          <span style={{ opacity: 0.8 }}>Promedio por cita</span>
                          <b>
                            {row.completedAppointments > 0
                              ? formatCRC(row.totalRevenue / row.completedAppointments)
                              : formatCRC(0)}
                          </b>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />

              <Bar
                yAxisId="left"
                dataKey="completedAppointments"
                fill="#b06d3b"
                radius={[10, 10, 0, 0]}
              />

              <Line
                yAxisId="right"
                type="monotone"
                dataKey="totalRevenue"
                stroke="#6b4423"
                strokeWidth={3}
                dot={{ r: 4 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}