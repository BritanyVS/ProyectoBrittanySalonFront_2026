"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";

import type { TopProduct } from "@/models/reports/TopProduct";
import { ReportService, HttpError } from "@/services/report.service";

const COLORS = ["#6b4423", "#b06d3b", "#d4b5a0", "#2c1810", "#8b5a3c", "#c49a7a"];

type Row = {
  id: number;
  name: string;   // nombre real
  label: string;  // label único (evita conflictos si se repite el nombre)
  value: number;
};

export default function TopSellingProductsDonut() {
  const [data, setData] = useState<TopProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await ReportService.getTopSellingProducts();

        // Mapeo con los campos reales del backend (igual que el tuyo)
        const mapped = (res as any[]).map((x: any) => ({
          productId: x.productId,
          productName: x.productName ?? x.name ?? "",
          price: Number(x.price ?? 0),
          totalSold: Number(x.totalSold ?? 0),
          totalRevenue: Number(x.totalRevenue ?? 0),
        })) as TopProduct[];

        if (!alive) return;
        setData(mapped);
      } catch (e: any) {
        if (!alive) return;
        setError(e instanceof HttpError ? e.message : "No se pudo cargar Top productos vendidos.");
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const chartData: Row[] = useMemo(() => {
    const rows = data
      .filter((p) => (p.totalSold ?? 0) > 0)
      .map((p) => {
        const name = p.productName?.trim()
          ? p.productName.trim()
          : `Producto #${p.productId}`;

        return {
          id: p.productId,
          name,
          // label único para que si se repite el nombre no “choque”
          label: `${name} (#${p.productId})`,
          value: p.totalSold ?? 0,
        };
      });

    // Opcional: ordenar desc para que lista y colores sean consistentes
    rows.sort((a, b) => b.value - a.value);

    return rows;
  }, [data]);

  const total = useMemo(() => chartData.reduce((acc, x) => acc + x.value, 0), [chartData]);

  if (loading) return <div style={{ padding: 8 }}>Cargando...</div>;
  if (error) return <div style={{ padding: 8, color: "crimson" }}>{error}</div>;
  if (chartData.length === 0) return <div style={{ padding: 8, opacity: 0.75 }}>No hay datos para mostrar.</div>;

 return (
  <div style={{ display: "grid", gap: 16 }}>
    {/* Donut grande */}
    <div style={{ width: "100%", minWidth: 0, height: 400 }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="label"
            cx="50%"
            cy="52%"
            innerRadius={95}
            outerRadius={135}
            paddingAngle={2}
          >
            {chartData.map((row, index) => (
              <Cell key={row.id} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>

          <Tooltip
            formatter={(value: any) => {
              const v = Number(value || 0);
              const pct = total > 0 ? ((v / total) * 100).toFixed(1) : "0.0";
              return [`${v} (${pct}%)`, "Cantidad"];
            }}
            labelFormatter={(label) => `Producto: ${String(label).replace(/\s*\(#\d+\)$/, "")}`}
          />

          <Legend
            formatter={(value: any) => String(value).replace(/\s*\(#\d+\)$/, "")}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>

    {/* Lista abajo */}
    <div style={{ display: "grid", gap: 10, minWidth: 0 }}>
      {chartData.map((row, idx) => {
        const pct = total > 0 ? ((row.value / total) * 100).toFixed(1) : "0.0";
        return (
          <div
            key={row.id}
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
                  width: 12,
                  height: 12,
                  borderRadius: 4,
                  background: COLORS[idx % COLORS.length],
                  flex: "0 0 auto",
                }}
              />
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
                <div style={{ fontSize: 12, opacity: 0.7 }}>ID: {row.id}</div>
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 900, color: "#6b4423" }}>{row.value}</div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>{pct}%</div>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
}