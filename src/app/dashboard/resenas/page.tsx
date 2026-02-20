"use client";

import ReviewTable from '@/components/tables/ReviewTable';

export const metadata = {
  title: 'Dashboard - Reseñas',
};

export default function Page() {
  return (
    <main style={{ padding: '2rem 0' }}>
      <div className="container">
        <h1 className="mb-4">Gestión de Reseñas</h1>
        <ReviewTable />
      </div>
    </main>
  );
}
