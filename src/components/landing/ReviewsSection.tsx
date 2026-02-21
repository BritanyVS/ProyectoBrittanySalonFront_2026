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
    <section id="reviews" style={{ padding: '4rem 0', background: '#fff' }}>
      <div className="container">

        {/* ── Figma header ──────────────────────────────────────── */}
        <div className="text-center mb-5">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 14 }}>
            <span style={{ flex: '0 0 70px', height: 1, background: '#b8936a' }} />
            <span style={{ color: '#b8936a', fontSize: 12, letterSpacing: 4, fontWeight: 700, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
              Testimonios
            </span>
            <span style={{ flex: '0 0 70px', height: 1, background: '#b8936a' }} />
          </div>
          <h2 style={{ fontWeight: 800, fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', color: '#2c1810', marginBottom: 10 }}>
            Que Piensan Nuestros Clientes
          </h2>
          <p style={{ color: '#888', fontSize: 15, marginBottom: 0 }}>
            La satisfaccion de nuestros clientes es nuestra mayor recompensa
          </p>
          {showAverage && reviews.length > 0 && (
            <div style={{ marginTop: 10, color: '#b8936a', fontSize: 13 }}>
              {[1,2,3,4,5].map(i => (
                <i key={i} className={i <= Math.round(average) ? 'bi bi-star-fill' : 'bi bi-star'}
                  style={{ color: i <= Math.round(average) ? '#f5b120' : '#ddd', marginRight: 2, fontSize: 14 }} />
              ))}
              <span style={{ marginLeft: 6, color: '#888' }}>{average} / 5 &mdash; {reviews.length} resena{reviews.length !== 1 ? 's' : ''}</span>
            </div>
          )}
        </div>

        {/* ── Filtros compactos ──────────────────────────────────── */}
        <div className="d-flex flex-wrap gap-2 justify-content-center mb-4">
          <select className="form-select form-select-sm" style={{ width: 'auto' }} value={uiOrderBy} onChange={e => setUiOrderBy(e.target.value as any)}>
            <option value="date">Mas recientes</option>
            <option value="rating">Mejor valoradas</option>
          </select>
          <select className="form-select form-select-sm" style={{ width: 'auto' }} value={uiMinRating} onChange={e => setUiMinRating(Number(e.target.value))}>
            <option value={0}>Todas las estrellas</option>
            <option value={4}>4+ estrellas</option>
            <option value={5}>Solo 5 estrellas</option>
          </select>
          <select className="form-select form-select-sm" style={{ width: 'auto' }} value={uiLimit} onChange={e => setUiLimit(Number(e.target.value))}>
            <option value={3}>Ver 3</option>
            <option value={6}>Ver 6</option>
            <option value={9}>Ver 9</option>
          </select>
        </div>

        {/* ── Formulario (solo clientes) ─────────────────────────── */}
        {user?.role === 'CLIENT' && (
          <div className="mb-5" style={{ maxWidth: 560, margin: '0 auto 3rem' }}>
            <ReviewsForm createReview={createReview} />
          </div>
        )}

        {/* ── Grid de testimonios ────────────────────────────────── */}
        {loading ? (
          <div className="text-center py-5" style={{ color: '#b8936a' }}>
            <span className="spinner-border spinner-border-sm me-2"></span>Cargando resenas...
          </div>
        ) : list.length === 0 ? (
          <div className="text-center py-5" style={{ color: '#aaa' }}>
            <i className="bi bi-chat-left-text" style={{ fontSize: 32, display: 'block', marginBottom: 8 }}></i>
            Aun no hay resenas. Se el primero en compartir tu experiencia.
          </div>
        ) : (
          <div className="row g-5">
            {list.map(r => (
              <div key={r.reviewId} className="col-12 col-md-6 col-lg-4" style={{ paddingTop: 24 }}>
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
        )}

        {reviews.length > uiLimit && (
          <div className="text-center mt-5">
            <button
              className="btn"
              style={{ borderColor: '#b8936a', color: '#6b4423', padding: '10px 32px', borderRadius: 8 }}
              onClick={() => setUiLimit(l => l + 6)}
            >
              Ver mas resenas
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
