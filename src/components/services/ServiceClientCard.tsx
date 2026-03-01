"use client";

import React from "react";
import type { Service } from "@/models/Service";

function formatCRC(amount: number) {
  try {
    return new Intl.NumberFormat("es-CR", {
      style: "currency",
      currency: "CRC",
      maximumFractionDigits: 0, // opcional (colones normalmente sin decimales)
    }).format(amount);
  } catch {
    return `₡ ${Number(amount || 0).toLocaleString("es-CR")}`;
  }
}

export default function ServiceClientCard({
  service,
  onView,
}: {
  service: Service;
  onView?: (service: Service) => void;
}) {
  const name = service.serviceName?.trim() || "Servicio";
  const type = service.serviceType?.trim() || "Sin tipo";
  const desc = service.serviceDescription?.trim() || "Sin descripción disponible.";
  const price = Number(service.price ?? 0);
  const minutes = Number(service.durationMinutes ?? 0);

  return (
    <article
      style={{
        border: "1px solid #eee",
        borderRadius: 18,
        background: "white",
        overflow: "hidden",
        boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
        display: "grid",
        gridTemplateRows: "180px 1fr",
      }}
    >
      {/* Imagen */}
      <div style={{ position: "relative", background: "#f5f5f5" }}>
        {service.imageUrl ? (
          <img
            src={service.imageUrl}
            alt={name}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "grid",
              placeItems: "center",
              color: "rgba(0,0,0,0.35)",
              fontSize: 14,
            }}
          >
            Sin imagen
          </div>
        )}

        {/* Badge tipo */}
        <div
          style={{
            position: "absolute",
            left: 12,
            top: 12,
            padding: "6px 10px",
            borderRadius: 999,
            background: "rgba(255,255,255,0.9)",
            border: "1px solid rgba(0,0,0,0.06)",
            fontSize: 12,
            fontWeight: 800,
          }}
        >
          {type}
        </div>

      </div>

      {/* Contenido */}
      <div style={{ padding: 14, display: "grid", gap: 10 }}>
        <div style={{ display: "grid", gap: 4 }}>
          <div style={{ fontWeight: 900, color: "#2c1810", fontSize: 16, lineHeight: 1.2 }}>
            {name}
          </div>
          <div
            style={{
              fontSize: 13,
              opacity: 0.75,
              overflow: "hidden",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              minHeight: 34,
            }}
            title={desc}
          >
            {desc}
          </div>
        </div>

        {/* Chips info */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <span
            style={{
              padding: "6px 10px",
              borderRadius: 999,
              background: "rgba(176,109,59,0.10)",
              border: "1px solid rgba(176,109,59,0.18)",
              fontSize: 12,
              fontWeight: 800,
              color: "#6b4423",
            }}
          >
            {formatCRC(price)}
          </span>

          <span
            style={{
              padding: "6px 10px",
              borderRadius: 999,
              background: "rgba(107,68,35,0.08)",
              border: "1px solid rgba(107,68,35,0.14)",
              fontSize: 12,
              fontWeight: 800,
              color: "#2c1810",
            }}
          >
            {minutes} min
          </span>
        </div>

        {/* CTA */}
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: 6 }}>
          <button
            type="button"
            className="btn btn-outline-dark"
            style={{ borderRadius: 12 }}
            onClick={() => onView?.(service)}
          >
            Ver detalles
          </button>

          {/* Botón opcional para reservar (si lo querés luego) */}
          {/* <button type="button" className="btn btn-dark" style={{ borderRadius: 12 }}>
            Reservar
          </button> */}
        </div>
      </div>
    </article>
  );
}