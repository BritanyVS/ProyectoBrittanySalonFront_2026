"use client";

import ReviewTable from '@/components/tables/ReviewTable';
import useAuthGuard from '@/hooks/useAuth';

export const metadata = {
  title: 'Dashboard - Reseñas',
};

export default function Page() {
  // Redirect to /login if not authenticated (simple client-side guard)
  useAuthGuard('/login');

  return (
    <main style={{ padding: '2rem 0' }}>
      <div className="container">
        <h1 className="mb-4">Gestión de Reseñas</h1>
        <ReviewTable />
      </div>
    </main>
  );
}
