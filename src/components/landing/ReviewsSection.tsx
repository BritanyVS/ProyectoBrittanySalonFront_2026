"use client";

import React from 'react';
import useReviews from '@/hooks/useReviews';
import ReviewCard from '@/components/ui/ReviewCard';

interface Props {
  limit?: number;
  orderBy?: 'date' | 'rating';
  sortDir?: 'asc' | 'desc';
  minRating?: number;
  onlyWithImage?: boolean;
  showAverage?: boolean;
}

export default function ReviewsSection({
  limit = 6,
  orderBy = 'date',
  sortDir = 'desc',
  minRating = 0,
  onlyWithImage = false,
  showAverage = true,
}: Props) {
  const { reviews, loading, error } = useReviews();

  if (loading) return <div>Cargando reseñas...</div>;
  if (error) return <div className="text-danger">Error cargando reseñas</div>;

  // Filter
  const filtered = reviews.filter(r => {
    if (!r) return false;
    if (minRating && (typeof r.rating !== 'number' || r.rating < minRating)) return false;
    if (onlyWithImage && !r.imageUrl) return false;
    return true;
  });

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    if (orderBy === 'rating') {
      const av = (a.rating ?? 0) - (b.rating ?? 0);
      return sortDir === 'asc' ? av : -av;
    }
    // default: date
    const da = a.reviewDate ? new Date(a.reviewDate).getTime() : 0;
    const db = b.reviewDate ? new Date(b.reviewDate).getTime() : 0;
    const diff = da - db;
    return sortDir === 'asc' ? diff : -diff;
  });

  const list = sorted.slice(0, limit);

  // Average (over all reviews, not only the slice)
  const average = reviews.length
    ? Number((reviews.reduce((s, r) => s + (r.rating ?? 0), 0) / reviews.length).toFixed(2))
    : 0;

  return (
    <section style={{ padding: '3rem 0' }}>
      <div className="container">
        <div className="mb-4 text-center">
          <h2>Reseñas de clientes</h2>
          <p className="text-muted">Lo que dicen nuestros clientes</p>
          {showAverage && (
            <div className="mt-2">
              <strong>Valoración media:</strong> {average} / 5 ({reviews.length} reseñas)
            </div>
          )}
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
