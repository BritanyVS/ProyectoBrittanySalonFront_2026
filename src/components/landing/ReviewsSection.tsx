"use client";

import React, { useState } from 'react';
import useReviews from '@/hooks/useReviews';
import ReviewCard from '@/components/ui/ReviewCard';
import ReviewsForm from '@/components/reviews/ReviewsForm';
import { useAuth } from '@/hooks/useAuth';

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
  // All hooks MUST come before any early returns (React rules of hooks)
  const { reviews, loading, error, createReview, updateClient, deleteReview, addResponse, employeeUpdate, deleteResponse } = useReviews();
  const { user } = useAuth();
  const [uiOrderBy, setUiOrderBy] = useState<typeof orderBy>(orderBy);
  const [uiSortDir, setUiSortDir] = useState<typeof sortDir>(sortDir);
  const [uiMinRating, setUiMinRating] = useState<number>(minRating);
  const [uiOnlyWithImage, setUiOnlyWithImage] = useState<boolean>(onlyWithImage);
  const [uiLimit, setUiLimit] = useState<number>(limit);

  if (loading) return <div>Cargando reseñas...</div>;
  if (error) return <div className="text-danger">Error cargando reseñas</div>;

  // Filter (driven by UI controls)
  const filtered = reviews.filter(r => {
    if (!r) return false;
    if (uiMinRating && (typeof r.rating !== 'number' || r.rating < uiMinRating)) return false;
    if (uiOnlyWithImage && !r.imageUrl) return false;
    return true;
  });

  // Sort (driven by UI controls)
  const sorted = [...filtered].sort((a, b) => {
    if (uiOrderBy === 'rating') {
      const av = (a.rating ?? 0) - (b.rating ?? 0);
      return uiSortDir === 'asc' ? av : -av;
    }
    // default: date
    const da = a.reviewDate ? new Date(a.reviewDate).getTime() : 0;
    const db = b.reviewDate ? new Date(b.reviewDate).getTime() : 0;
    const diff = da - db;
    return uiSortDir === 'asc' ? diff : -diff;
  });

  const list = sorted.slice(0, uiLimit);

  // Average (over all reviews, not only the slice)
  const average = reviews.length
    ? Number((reviews.reduce((s, r) => s + (r.rating ?? 0), 0) / reviews.length).toFixed(2))
    : 0;

  return (
    <section id="reviews" style={{ padding: '3rem 0' }}>
      <div className="container">
        <div className="mb-4 text-center">
          <h2>Reseñas</h2>
          <h3>Qué Piensan Nuestros Clientes</h3>
          <p className="text-muted">La satisfacción de nuestros clientes es nuestra mayor recompensa.</p>
          {showAverage && (
            <div className="mt-2">
              <strong>Valoración media:</strong> {average} / 5 ({reviews.length} reseñas)
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="row mb-3">
          <div className="col-12 col-md-3 mb-2">
            <label className="form-label">Ordenar por</label>
            <select className="form-select" value={uiOrderBy} onChange={e => setUiOrderBy(e.target.value as any)}>
              <option value="date">Fecha</option>
              <option value="rating">Valoración</option>
            </select>
          </div>
          <div className="col-6 col-md-2 mb-2">
            <label className="form-label">Dirección</label>
            <select className="form-select" value={uiSortDir} onChange={e => setUiSortDir(e.target.value as any)}>
              <option value="desc">Desc</option>
              <option value="asc">Asc</option>
            </select>
          </div>
          <div className="col-6 col-md-2 mb-2">
            <label className="form-label">Min. valoración</label>
            <select className="form-select" value={uiMinRating} onChange={e => setUiMinRating(Number(e.target.value))}>
              <option value={0}>Todas</option>
              <option value={1}>1+</option>
              <option value={2}>2+</option>
              <option value={3}>3+</option>
              <option value={4}>4+</option>
              <option value={5}>5</option>
            </select>
          </div>
          <div className="col-6 col-md-2 mb-2 d-flex align-items-end">
            <div className="form-check">
              <input className="form-check-input" type="checkbox" checked={uiOnlyWithImage} onChange={e => setUiOnlyWithImage(e.target.checked)} id="onlyWithImage" />
              <label className="form-check-label" htmlFor="onlyWithImage">Solo con imagen</label>
            </div>
          </div>
          <div className="col-6 col-md-3 mb-2">
            <label className="form-label">Mostrar</label>
            <select className="form-select" value={uiLimit} onChange={e => setUiLimit(Number(e.target.value))}>
              <option value={3}>3</option>
              <option value={6}>6</option>
              <option value={9}>9</option>
              <option value={12}>12</option>
            </select>
          </div>
        </div>

        {user?.role === 'CLIENT' && (
          <div className="mb-4">
            <ReviewsForm createReview={createReview} />
          </div>
        )}

        <div className="row g-3">
          {list.map(r => (
            <div key={r.reviewId} className="col-12 col-md-6 col-lg-4">
              <ReviewCard
                review={r}
                currentUserId={user?.id}
                currentUserRole={user?.role}
                onEditComment={async (id, comment, rating) => { await updateClient(id, { comment, rating }); }}
                onDeleteReview={async (id) => { await deleteReview(id); }}
                onAddResponse={async (id, response) => { if (user?.id) await addResponse(id, { employeeId: user.id, response }); }}
                onEditResponse={async (id, response) => { await employeeUpdate(id, { response }); }}
                onDeleteResponse={async (id) => { await deleteResponse(id); }}
              />
            </div>
          ))}
        </div>

        {reviews.length > limit && (
          <div className="text-center mt-4">
            <a href="/reviews/new" className="btn btn-outline-primary">Ver más reseñas</a>
          </div>
        )}
      </div>
    </section>
  );
}
