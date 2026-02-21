"use client";

import React, { useState } from 'react';
import useReviews from '@/hooks/useReviews';
import ReviewCard from '@/components/ui/ReviewCard';
import ReviewsForm from '@/components/reviews/ReviewsForm';
import { useAuth } from '@/hooks/useAuth';
import styles from './ReviewsSection.module.css';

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
    <section id="reviews" className={styles.section}>
      <div className="container">

        {/* ── Header ──────────────────────────────────────────── */}
        <div className={styles.headerBlock}>
          <div className="section-label">TESTIMONIOS</div>
          <h2 className="section-title">Que Piensan Nuestros Clientes</h2>
          <p className="section-description mx-auto">
            La satisfaccion de nuestros clientes es nuestra mayor recompensa
          </p>
          {showAverage && reviews.length > 0 && (
            <div className={styles.averageRow}>
              {[1,2,3,4,5].map(i => (
                <i key={i}
                  className={i <= Math.round(average)
                    ? `bi bi-star-fill ${styles.averageStar}`
                    : `bi bi-star ${styles.averageStarEmpty}`}
                />
              ))}
              <span className={styles.averageText}>
                {average} / 5 &mdash; {reviews.length} resena{reviews.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>

        {/* ── Filtros compactos ──────────────────────────────────── */}
        <div className={styles.filterBar}>
          <select className={styles.filterSelect} value={uiOrderBy} onChange={e => setUiOrderBy(e.target.value as any)}>
            <option value="date">Mas recientes</option>
            <option value="rating">Mejor valoradas</option>
          </select>
          <select className={styles.filterSelect} value={uiMinRating} onChange={e => setUiMinRating(Number(e.target.value))}>
            <option value={0}>Todas las estrellas</option>
            <option value={4}>4+ estrellas</option>
            <option value={5}>Solo 5 estrellas</option>
          </select>
          <select className={styles.filterSelect} value={uiLimit} onChange={e => setUiLimit(Number(e.target.value))}>
            <option value={3}>Ver 3</option>
            <option value={6}>Ver 6</option>
            <option value={9}>Ver 9</option>
          </select>
        </div>

        {/* ── Formulario (solo clientes) ─────────────────────────── */}
        {user?.role === 'CLIENT' && (
          <div style={{ maxWidth: 560, margin: '0 auto 3rem' }}>
            <ReviewsForm createReview={createReview} />
          </div>
        )}

        {/* ── Grid de testimonios ────────────────────────────────── */}
        {loading ? (
          <div className={styles.stateBox}>
            <span className="spinner-border spinner-border-sm me-2" style={{ color: '#b8936a' }} />
            Cargando resenas...
          </div>
        ) : list.length === 0 ? (
          <div className={styles.stateBox}>
            <i className={`bi bi-chat-left-text ${styles.stateIcon}`} />
            Aun no hay resenas. Se el primero en compartir tu experiencia.
          </div>
        ) : (
          <div className={styles.grid}>
            {list.map(r => (
              <ReviewCard
                key={r.reviewId}
                review={r}
                currentUserId={user?.id}
                currentUserRole={user?.role}
                onEditComment={async (id, comment, rating) => { await updateClient(id, user!.id, { comment, rating }); }}
                onDeleteReview={async (id) => { await deleteReview(id, user!.id); }}
                onAddResponse={async (id, response) => { if (user?.id) await addResponse(id, { employeeId: user.id, response }); }}
                onEditResponse={async (id, response) => { await employeeUpdate(id, { response }); }}
                onDeleteResponse={async (id) => { await deleteResponse(id); }}
              />
            ))}
          </div>
        )}

        {reviews.length > uiLimit && (
          <div className={styles.loadMoreWrap}>
            <button className={styles.loadMoreBtn} onClick={() => setUiLimit(l => l + 6)}>
              <i className="bi bi-arrow-down-circle" />
              Ver mas resenas
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
