"use client";

import { useEffect, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

import SummaryCards from "@/components/dashboard/SummaryCards";
import TopLoyalClientsChart from "@/components/dashboard/TopLoyalClientsChart";
import TopSellingProductsDonut from "@/components/dashboard/TopSellingProductsDonut";
import DashboardCard from "@/components/ui/DashboardCard";
import DailyPaymentsTable from "@/components/dashboard/DailyPaymentsTable";
import DailyTotalCard from "@/components/dashboard/DailyTotalCard";
import MonthlyRevenueChart from "@/components/dashboard/MonthlyRevenueChart";
import TopServicesChart from "@/components/dashboard/TopServicesChart";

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

            {/* ✅ Un solo grid (se elimina el hueco) */}
            <div
              style={{
                display: "grid",
                gap: 16,
                gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr)",
                alignItems: "start",
                alignContent: "start",
              }}
            >
              {/* IZQUIERDA */}
              <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
                <DashboardCard
                  title="Clientes más fieles"
                  subtitle="Top 5 por citas completadas"
                >
                  <TopLoyalClientsChart />
                </DashboardCard>

                <DashboardCard
                  title="Pagos del día"
                  subtitle="Detalle de pagos (filtrable por fecha)"
                >
                  <DailyPaymentsTable />
                </DashboardCard>

                <DashboardCard title="Top servicios" subtitle="Citas completadas e ingresos (con minutos en tooltip)">
                  <TopServicesChart />
                </DashboardCard>
              </div>

              {/* DERECHA */}
              <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
                <DashboardCard
                  title="Top productos"
                  subtitle="Distribución por cantidad vendida"
                >
                  <TopSellingProductsDonut />
                </DashboardCard>

                <DashboardCard
                  title="Total de pagos"
                  subtitle="Resumen del día (filtrable por fecha)"
                >
                  <DailyTotalCard />
                </DashboardCard>

               <DashboardCard title="Ingresos mensuales" subtitle="Tendencia por mes (filtrable por año)">
                <MonthlyRevenueChart />
               </DashboardCard>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}