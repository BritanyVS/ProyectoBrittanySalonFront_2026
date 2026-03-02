"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ServiceService } from "@/services/service.service";
import type { Service } from "@/models/Service";
import ServiceClientCard from "@/components/services/ServiceClientCard";

function formatCRC(amount: number) {
  try {
    return new Intl.NumberFormat("es-CR", {
      style: "currency",
      currency: "CRC",
      maximumFractionDigits: 0, 
    }).format(amount);
  } catch {
    return `₡ ${Number(amount || 0).toLocaleString("es-CR")}`;
  }
}

export default function ClientServicesPage() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedService, setSelectedService] = useState<Service | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await ServiceService.getAllServices(true, false);
        setServices(data ?? []);
      } catch (e) {
        console.error(e);
        setError("Error al cargar los servicios.");
        setServices([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return services;

    return services.filter((s) => {
      const name = s.serviceName?.toLowerCase() ?? "";
      const type = s.serviceType?.toLowerCase() ?? "";
      const desc = s.serviceDescription?.toLowerCase() ?? "";
      return name.includes(q) || type.includes(q) || desc.includes(q);
    });
  }, [services, searchTerm]);

  const openDetails = (service: Service) => setSelectedService(service);
  const closeDetails = () => setSelectedService(null);

  return (
    <>
      <Navbar />

      <main className="container py-5" style={{ minHeight: "70vh", position: "relative" }}>
        <button
          type="button"
          className="btn"
          onClick={() => router.push('/dashboard')}
          style={{
            position: 'fixed',
            top: '90px',
            right: '20px',
            backgroundColor: '#6c757d',
            color: 'white',
            padding: '10px 20px',
            borderRadius: '8px',
            fontSize: '0.95rem',
            fontWeight: '500',
            border: 'none',
            transition: 'all 0.3s ease',
            zIndex: 1000,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = '#5a6268';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = '#6c757d';
          }}
        >
          <i className="bi bi-arrow-left"></i>
          Volver
        </button>

        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
          <div>
            <h1 className="mb-1">Servicios</h1>
            <p className="mb-0 text-muted">
              Explora los servicios disponibles (solo lectura).
            </p>
          </div>

          <div style={{ width: 380, maxWidth: "100%" }}>
            <label className="form-label mb-1" htmlFor="searchServices">
              Buscar
            </label>
            <input
              id="searchServices"
              className="form-control"
              placeholder="Ej: corte, uñas, keratina..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm.trim() && (
              <div className="d-flex align-items-center gap-2 mt-2">
                <small className="text-muted">
                  Mostrando {filtered.length} de {services.length}
                </small>
                <button
                  className="btn btn-sm btn-link text-decoration-none"
                  onClick={() => setSearchTerm("")}
                >
                  Limpiar
                </button>
              </div>
            )}
          </div>
        </div>

        {loading && (
          <div className="text-center py-5">
            <div className="spinner-border" role="status" aria-label="Cargando" />
            <div className="mt-3 text-muted">Cargando servicios...</div>
          </div>
        )}

        {!loading && error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="text-center py-5 text-muted">
            No hay servicios para mostrar.
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div
            style={{
              display: "grid",
              gap: 16,
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            }}
          >
            {filtered.map((s) => (
              <ServiceClientCard
                key={s.serviceId}
                service={s}
                onView={openDetails}
              />
            ))}
          </div>
        )}

        {selectedService && (
          <div
            className="modal fade show d-block"
            onClick={closeDetails}
            style={{ background: "rgba(0,0,0,0.35)" }}
          >
            <div
              className="modal-dialog modal-dialog-centered modal-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-content" style={{ borderRadius: 16, overflow: "hidden" }}>
                <div className="modal-header" style={{ background: "#fff8f0" }}>
                  <h5 className="modal-title" style={{ fontWeight: 900, color: "#2c1810" }}>
                    {selectedService.serviceName}
                  </h5>
                  <button type="button" className="btn-close" onClick={closeDetails} />
                </div>

                <div className="modal-body">
                  <div className="row g-4">
                    <div className="col-md-5">
                      {selectedService.imageUrl ? (
                        <img
                          src={selectedService.imageUrl}
                          alt={selectedService.serviceName}
                          className="img-fluid rounded"
                          style={{ width: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <div
                          className="bg-light rounded d-flex align-items-center justify-content-center"
                          style={{ width: "100%", height: 220 }}
                        >
                          <span className="text-muted">Sin imagen</span>
                        </div>
                      )}
                    </div>

                    <div className="col-md-7">
                      <div className="mb-3">
                        <div className="text-muted small">DESCRIPCIÓN</div>
                        <div>
                          {selectedService.serviceDescription?.trim() || "Sin descripción."}
                        </div>
                      </div>

                      <div className="row">
                        <div className="col-6 mb-3">
                          <div className="text-muted small">PRECIO</div>
                          <div className="fw-bold" style={{ color: "#6b4423" }}>
                            {formatCRC(Number(selectedService.price ?? 0))}
                          </div>
                        </div>
                        <div className="col-6 mb-3">
                          <div className="text-muted small">DURACIÓN</div>
                          <div className="fw-semibold">
                            {Number(selectedService.durationMinutes ?? 0)} minutos
                          </div>
                        </div>
                      </div>

                      <div className="mb-2">
                        <div className="text-muted small">TIPO</div>
                        <span className="badge bg-secondary">
                          {selectedService.serviceType || "Sin tipo"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="modal-footer">
                  <button className="btn btn-secondary" onClick={closeDetails}>
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}