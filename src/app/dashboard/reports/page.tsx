"use client";

import { useEffect, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

import SummaryCards from "@/components/dashboard/SummaryCards";
import TopLoyalClientsChart from "@/components/dashboard/TopLoyalClientsChart";
import TopSellingProductsDonut from "@/components/dashboard/TopSellingProductsDonut";
import DashboardCard from "@/components/ui/DashboardCard";

export default function ReportsDashboardPage() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(false);
  }, []);

  return (
    <>
      <Navbar />

      <main style={{ padding: "24px 0", background: "#f7f7f8", minHeight: "100vh" }}>
        {loading ? (
          <div className="container" style={{ paddingTop: 60, paddingBottom: 60 }}>
            <div className="d-flex justify-content-center">
              <div className="spinner-border" role="status" aria-label="Cargando">
                <span className="visually-hidden">Cargando...</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="container" style={{ display: "grid", gap: 16 }}>
            <div>
              <h1 style={{ margin: 0 }}>Tablero de Reportes</h1>
              <p style={{ margin: "6px 0 0", opacity: 0.75 }}>
                Resumen general y visualizaciones
              </p>
            </div>

            {/* Fila 1: métricas */}
            <DashboardCard title="Resumen" subtitle="Indicadores principales">
              <SummaryCards />
            </DashboardCard>

            {/* Fila 2: grid grande */}
            <div
              style={{
                display: "grid",
                gap: 16,
                gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr)",
                alignItems: "start",
              }}
            >
              <DashboardCard title="Clientes más fieles" subtitle="Top 5 por citas completadas">
                <TopLoyalClientsChart />
              </DashboardCard>

              <div style={{ display: "grid", gap: 16 }}>
                <DashboardCard title="Top productos" subtitle="Distribución por cantidad vendida">
                  <TopSellingProductsDonut />
                </DashboardCard>

                <DashboardCard title="Próximo módulo" subtitle="Aquí va otra gráfica o tabla">
                  <div style={{ opacity: 0.7 }}>
                    Espacio reservado para: ingresos mensuales / citas por estado / etc.
                  </div>
                </DashboardCard>
              </div>
            </div>

            {/* Fila 3: dos cards */}
            <div
              style={{
                display: "grid",
                gap: 16,
                gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
              }}
            >
              <DashboardCard title="Otra tarjeta" subtitle="Ej: ingresos mensuales">
                <div style={{ opacity: 0.7 }}>Aquí va tu próxima gráfica</div>
              </DashboardCard>

              <DashboardCard title="Otra tarjeta" subtitle="Ej: pagos del día">
                <div style={{ opacity: 0.7 }}>Aquí va tu próxima tabla</div>
              </DashboardCard>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}