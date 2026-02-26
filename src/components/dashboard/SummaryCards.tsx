"use client";

import SummaryCard from "./SummaryCard";

export default function SummaryCards() {
  // Mock (luego en #422 lo conectas al endpoint)
  const data = {
    totalIncome: 250000,
    totalAppointments: 38,
    totalClients: 15,
    activeServices: 12,
  };

  return (
    <div
      style={{
        display: "grid",
        gap: 12,
        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
      }}
    >
      <SummaryCard title="Ingresos" value={`₡ ${data.totalIncome.toLocaleString()}`} />
      <SummaryCard title="Citas" value={data.totalAppointments.toString()} />
      <SummaryCard title="Clientes" value={data.totalClients.toString()} />
      <SummaryCard title="Servicios activos" value={data.activeServices.toString()} />
    </div>
  );
}