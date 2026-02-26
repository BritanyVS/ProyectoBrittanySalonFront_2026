"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";

import type { TopClient } from "@/models/reports/TopClient";
import { ReportService, HttpError } from "@/services/report.service";

const COLORS = ["#6b4423", "#b06d3b", "#d4b5a0", "#2c1810", "#8b5a3c"];

type ChartRow = {
  clientId: number;
  name: string;      // nombre para mostrar
  label: string;     // label único para el eje Y (evita que se combinen)
  citas: number;
};

export default function TopLoyalClientsChart() {
  const [data, setData] = useState<TopClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await ReportService.getTop5LoyalClients();

        const mapped = res.map((x: any) => ({
          clientId: Number(x.clientId),
          clientName: (x.clientName ?? x.name ?? x.fullName ?? "").toString(),
          completedAppointments: Number(x.completedAppointments ?? x.completed ?? x.count ?? 0),
        })) as TopClient[];

        if (!alive) return;
        setData(mapped);
      } catch (e: any) {
        if (!alive) return;
        setError(e instanceof HttpError ? e.message : "No se pudo cargar el Top 5 de clientes.");
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const chartData: ChartRow[] = useMemo(() => {
    const base = data.map((c) => {
      const name = c.clientName?.trim() ? c.clientName.trim() : `Cliente #${c.clientId}`;
      return {
        clientId: c.clientId,
        name,
        // label lo hacemos único por ID para evitar que el eje Y “colapse” duplicados
        label: `${name} (#${c.clientId})`,
        citas: c.completedAppointments ?? 0,
      };
    });

    // (Opcional) ordena descendente por citas para que se vea más “ranking”
    base.sort((a, b) => b.citas - a.citas);

    return base;
  }, [data]);

  // ✅ “Limpio”: SIN card externa (sin border/shadow), solo contenido
  if (loading) return <div style={{ padding: 8 }}>Cargando...</div>;
  if (error) return <div style={{ padding: 8, color: "crimson" }}>{error}</div>;
  if (chartData.length === 0) return <div style={{ padding: 8, opacity: 0.75 }}>No hay datos para mostrar.</div>;

  return (
    <div>
      {/* Chart */}
      <div style={{ width: "100%", minWidth: 0, height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 10, right: 20, left: 80, bottom: 10 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" allowDecimals={false} />

            {/* Usamos label único, NO name */}
            <YAxis
              type="category"
              dataKey="label"
              width={200}
              tick={{ fontSize: 12 }}
              tickFormatter={(v: string) => (v.length > 24 ? v.slice(0, 24) + "…" : v)}
            />

            <Tooltip
              formatter={(value) => [`${value}`, "Citas completadas"]}
              labelFormatter={(label) => `Cliente: ${label}`}
            />

            <Bar dataKey="citas" radius={[0, 10, 10, 0]}>
              {chartData.map((row, index) => (
                <Cell key={row.clientId} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Lista debajo */}
      <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
        {chartData.map((row, idx) => (
          <div
            key={row.clientId}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid #f1f1f1",
              background: "white",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 900,
                  color: "white",
                  background: COLORS[idx % COLORS.length],
                  flex: "0 0 auto",
                }}
                title={`Puesto #${idx + 1}`}
              >
                {idx + 1}
              </div>

              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 800,
                    color: "#2c1810",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={row.name}
                >
                  {row.name}
                </div>
                <div style={{ fontSize: 12, opacity: 0.7 }}>ID: {row.clientId}</div>
              </div>
            </div>

            <div style={{ fontWeight: 900, color: "#6b4423" }}>{row.citas}</div>
          </div>
        ))}
      </div>
    </div>
  );
}