"use client";

import React from "react";

export default function DashboardCard({
  title,
  subtitle,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{
        border: "1px solid #eee",
        borderRadius: 16,
        background: "white",
        boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
        overflow: "hidden",

        // ✅ clave para que NO se estire en grids/flex layouts
        alignSelf: "start",
        height: "fit-content",
      }}
    >
      <header
        style={{
          padding: "14px 16px",
          borderBottom: "1px solid #f2f2f2",
          display: "flex",
          alignItems: "start",
          justifyContent: "space-between",
          gap: 12,
          background: "linear-gradient(135deg, #fff8f0 0%, #ffffff 70%)",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 900, color: "#2c1810" }}>{title}</div>
          {subtitle && <div style={{ fontSize: 12, opacity: 0.75 }}>{subtitle}</div>}
        </div>
        {right}
      </header>

      <div style={{ padding: 16 }}>{children}</div>
    </section>
  );
}