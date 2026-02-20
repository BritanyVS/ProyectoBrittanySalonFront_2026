"use client";

import React, { useState } from 'react';
import { ReviewCreateDto } from '@/models/Review';
import { useAuth } from '@/hooks/useAuth';
import { AlertService } from '@/components/common/AlertService';
import StarRating from '@/components/ui/StarRating';

type Props = {
  createReview: (dto: ReviewCreateDto) => Promise<any>;
};

export default function ReviewsForm({ createReview }: Props) {
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const { user } = useAuth();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      await AlertService.error('Debe iniciar sesión', 'Inicia sesión como cliente para dejar una reseña');
      return;
    }
    setLoading(true);
    try {
      const payload: ReviewCreateDto = {
        clientId: user.id,
        comment: comment.trim() || undefined,
        rating,
      } as ReviewCreateDto;

      const created = await createReview(payload);
      await AlertService.success('Reseña enviada', 'Gracias por tu opinión');
      setComment('');
      setRating(5);
      return created;
    } catch (err: any) {
      console.error(err);
      await AlertService.error('Error', err?.message || 'No se pudo enviar la reseña');
      throw err;
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="reviews-form">
      <div className="mb-2">
        <label className="form-label">Tu opinión</label>
        <textarea className="form-control" value={comment} onChange={e => setComment(e.target.value)} rows={3} placeholder="Escribe tu reseña" />
      </div>
      <div className="mb-3">
        <label className="form-label d-block">Calificación</label>
        <StarRating value={rating} onChange={setRating} size="lg" ariaLabel="Selecciona una calificación" />
        <small className="text-muted ms-2">{rating} {rating === 1 ? 'estrella' : 'estrellas'}</small>
      </div>
      <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Enviando...' : 'Enviar reseña'}</button>
    </form>
  );
}
