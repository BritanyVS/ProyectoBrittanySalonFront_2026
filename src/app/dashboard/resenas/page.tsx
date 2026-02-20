"use client";

import ReviewTable from '@/components/tables/ReviewTable';
import useAuthGuard from '@/hooks/useAuth';
import ReviewsForm from '@/components/reviews/ReviewsForm';
import { useAuth } from '@/hooks/useAuth';
import useReviews from '@/hooks/useReviews';

export const metadata = {
  title: 'Dashboard - Reseñas',
};

export default function Page() {
  // Redirect to /login if not authenticated (simple client-side guard)
  useAuthGuard('/login');

  const { user } = useAuth();
  const { createReview } = useReviews();

  return (
    <main style={{ padding: '2rem 0' }}>
      <div className="container">
        <h1 className="mb-4">Gestión de Reseñas</h1>
        {user?.role === 'CLIENT' && (
          <div className="mb-4">
            <h2>Dejar una reseña</h2>
            <ReviewsForm createReview={createReview} />
          </div>
        )}
        <ReviewTable />
      </div>
    </main>
  );
}
