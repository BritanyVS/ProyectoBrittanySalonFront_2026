"use client";

import { useEffect, useMemo, useState } from "react";
import SummaryCard from "./SummaryCard";
import type { BusinessSummary } from "@/models/reports/BusinessSummary";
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

export default function SummaryCards() {
  const [data, setData] = useState<BusinessSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await ReportService.getBusinessSummary();

        // defensivo
        const mapped: BusinessSummary = {
          totalRevenue: Number((res as any).totalRevenue ?? 0),
          completedAppointments: Number((res as any).completedAppointments ?? 0),
          activeClients: Number((res as any).activeClients ?? 0),
          activeServices: Number((res as any).activeServices ?? 0),
        };

        if (!alive) return;
        setData(mapped);
      } catch (e: any) {
        if (!alive) return;
        setError(e instanceof HttpError ? e.message : "No se pudo cargar el resumen del negocio.");
        setData(null);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const cards = useMemo(() => {
    return [
      { title: "Ingresos", value: data ? formatCRC(data.totalRevenue) : "—" },
      { title: "Citas completadas", value: data ? String(data.completedAppointments) : "—" },
      { title: "Clientes activos", value: data ? String(data.activeClients) : "—" },
      { title: "Servicios activos", value: data ? String(data.activeServices) : "—" },
    ];
  }, [data]);

  return (
    <div
      style={{
        display: "grid",
        gap: 12,
        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
      }}
    >
      {loading && (
        <>
          <SummaryCard title="Ingresos" value="Cargando..." />
          <SummaryCard title="Citas completadas" value="Cargando..." />
          <SummaryCard title="Clientes activos" value="Cargando..." />
          <SummaryCard title="Servicios activos" value="Cargando..." />
        </>
      )}

      {!loading && error && (
        <div style={{ gridColumn: "1 / -1", padding: 8, color: "crimson", fontWeight: 700 }}>
          {error}
        </div>
      )}

      {!loading && !error && cards.map((c) => (
        <SummaryCard key={c.title} title={c.title} value={c.value} />
      ))}
    </div>
  );
}