"use client";

import SummaryCards from "../../../components/dashboard/SummaryCards";

export default function ReportsDashboardPage() {
  return (
    <main className="container" style={{ padding: "2rem 0" }}>
      <h1 className="mb-4">Tablero de Reportes</h1>

      {/* #421: sección de tarjetas de resumen */}
      <SummaryCards />
    </main>
  );
}