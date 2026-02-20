"use client";

import React from 'react';
import useReviews from '@/hooks/useReviews';
import ReviewCard from '@/components/ui/ReviewCard';

interface Props {
  limit?: number;
}

export default function ReviewsSection({ limit = 6 }: Props) {
  const { reviews, loading, error } = useReviews();

  if (loading) return <div>Cargando reseñas...</div>;
  if (error) return <div className="text-danger">Error cargando reseñas</div>;

  const list = reviews.slice(0, limit);

  return (
    <section style={{ padding: '3rem 0' }}>
      <div className="container">
        <div className="mb-4 text-center">
          <h2>Reseñas de clientes</h2>
          <p className="text-muted">Lo que dicen nuestros clientes</p>
        </div>

        <div className="row g-3">
          {list.map(r => (
            <div key={r.reviewId} className="col-12 col-md-6 col-lg-4">
              <ReviewCard review={r} />
            </div>
          ))}
        </div>

        {reviews.length > limit && (
          <div className="text-center mt-4">
            <a href="/resenas/nueva" className="btn btn-outline-primary">Ver más reseñas</a>
          </div>
        )}
      </div>
    </section>
  );
}
