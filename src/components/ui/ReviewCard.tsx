"use client";

import React from 'react';
import Swal from 'sweetalert2';
import { Review } from '@/models/Review';
import StarRating from './StarRating';

interface Props {
  review: Review;
  currentUserId?: number;
  currentUserRole?: 'CLIENT' | 'EMPLOYEE';
  onDeleteReview?: (id: number) => Promise<void>;
  onEditComment?: (id: number, comment: string, rating: number) => Promise<void>;
  onAddResponse?: (id: number, response: string) => Promise<void>;
  onEditResponse?: (id: number, response: string) => Promise<void>;
  onDeleteResponse?: (id: number) => Promise<void>;
}

export default function ReviewCard({
  review,
  currentUserId,
  currentUserRole,
  onDeleteReview,
  onEditComment,
  onAddResponse,
  onEditResponse,
  onDeleteResponse,
}: Props) {
  const isOwnReview = currentUserRole === 'CLIENT' && currentUserId === review.clientId;
  const isEmployee  = currentUserRole === 'EMPLOYEE';

  const clientName = review.clientName || `Cliente ${review.clientId}`;
  const date       = new Date(review.reviewDate).toLocaleDateString('es-CR');
  const initials   = clientName.split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase();

  // ── client: edit own comment ───────────────────────────────────────────────
  const handleEditComment = async () => {
    const { value, isConfirmed } = await Swal.fire({
      title: 'Editar reseña',
      html: `
        <div class="text-start mb-3">
          <label class="form-label fw-semibold">Comentario</label>
          <textarea id="sw-comment" class="form-control" rows="3" maxlength="500">${review.comment ?? ''}</textarea>
        </div>
        <div class="text-start">
          <label class="form-label fw-semibold">Calificación (1-5)</label>
          <input id="sw-rating" type="number" class="form-control" min="1" max="5" value="${review.rating}" />
        </div>`,
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#6b4423',
      cancelButtonColor: '#6c757d',
      preConfirm: () => {
        const comment = (document.getElementById('sw-comment') as HTMLTextAreaElement).value.trim();
        const rating  = parseInt((document.getElementById('sw-rating') as HTMLInputElement).value);
        if (!comment) { Swal.showValidationMessage('El comentario no puede estar vacío'); return false; }
        if (comment.length < 10) { Swal.showValidationMessage('Mínimo 10 caracteres'); return false; }
        if (isNaN(rating) || rating < 1 || rating > 5) { Swal.showValidationMessage('Calificación debe ser entre 1 y 5'); return false; }
        return { comment, rating };
      },
    });
    if (!isConfirmed || !value) return;
    try {
      await onEditComment?.(review.reviewId, value.comment, value.rating);
      await Swal.fire({ icon: 'success', title: 'Reseña actualizada', timer: 1800, showConfirmButton: false, timerProgressBar: true });
    } catch {
      await Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo actualizar la reseña.' });
    }
  };

  // ── client: delete own review ──────────────────────────────────────────────
  const handleDeleteReview = async () => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Eliminar reseña',
      text: 'Esta acción es permanente. ¿Deseas continuar?',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      reverseButtons: true,
    });
    if (!result.isConfirmed) return;
    try {
      await onDeleteReview?.(review.reviewId);
    } catch {
      await Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo eliminar la reseña.' });
    }
  };

  // ── employee: add / edit response ─────────────────────────────────────────
  const handleUpsertResponse = async () => {
    const isEdit = !!review.response;
    const { value, isConfirmed } = await Swal.fire({
      title: isEdit ? 'Editar respuesta' : 'Responder reseña',
      html: `
        <div class="text-start">
          <label class="form-label fw-semibold">Respuesta</label>
          <textarea id="sw-response" class="form-control" rows="3" maxlength="500">${review.response ?? ''}</textarea>
        </div>`,
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#6b4423',
      cancelButtonColor: '#6c757d',
      preConfirm: () => {
        const response = (document.getElementById('sw-response') as HTMLTextAreaElement).value.trim();
        if (!response) { Swal.showValidationMessage('La respuesta no puede estar vacía'); return false; }
        return response;
      },
    });
    if (!isConfirmed || !value) return;
    try {
      if (isEdit) await onEditResponse?.(review.reviewId, value);
      else        await onAddResponse?.(review.reviewId, value);
      await Swal.fire({ icon: 'success', title: isEdit ? 'Respuesta actualizada' : 'Respuesta enviada', timer: 1800, showConfirmButton: false, timerProgressBar: true });
    } catch {
      await Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo guardar la respuesta.' });
    }
  };

  // ── employee: delete response ─────────────────────────────────────────────
  const handleDeleteResponse = async () => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Eliminar respuesta',
      text: '¿Deseas eliminar esta respuesta?',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      reverseButtons: true,
    });
    if (!result.isConfirmed) return;
    try {
      await onDeleteResponse?.(review.reviewId);
      await Swal.fire({ icon: 'success', title: 'Respuesta eliminada', timer: 1800, showConfirmButton: false, timerProgressBar: true });
    } catch {
      await Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo eliminar la respuesta.' });
    }
  };

  return (
    <div className="card h-100 shadow-sm">
      <div className="card-body d-flex flex-column">

        {/* Header */}
        <div className="d-flex align-items-center mb-2">
          <div style={{ width: 48, height: 48, borderRadius: 24, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 12, fontWeight: 700 }}>
            {initials}
          </div>
          <div className="flex-grow-1">
            <div className="fw-bold">{clientName}</div>
            <div className="text-muted small">{date}</div>
          </div>
          {/* Client: edit / delete own review */}
          {isOwnReview && (
            <div className="d-flex gap-1 ms-2">
              {onEditComment && (
                <button type="button" className="btn btn-sm btn-outline-secondary" title="Editar reseña" onClick={handleEditComment}>
                  <i className="bi bi-pencil"></i>
                </button>
              )}
              {onDeleteReview && (
                <button type="button" className="btn btn-sm btn-outline-danger" title="Eliminar reseña" onClick={handleDeleteReview}>
                  <i className="bi bi-trash"></i>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Stars */}
        <div className="mb-2">
          <StarRating value={review.rating} readOnly size="sm" />
        </div>

        {/* Comment */}
        <div className="mb-3" style={{ flex: 1 }}>
          <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{review.comment}</p>
        </div>

        {/* Image */}
        {review.imageUrl && (
          <div className="mt-2">
            <img src={review.imageUrl} alt="review" style={{ maxWidth: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 8 }} />
          </div>
        )}

        {/* Response thread */}
        <div className="mt-3 pt-2 border-top">
          {review.response ? (
            <div className="p-2 rounded" style={{ background: '#fff8f0' }}>
              <div className="d-flex align-items-start justify-content-between gap-2">
                <div>
                  <span className="fw-semibold small" style={{ color: '#6b4423' }}>
                    <i className="bi bi-chat-left-text me-1"></i>
                    {review.employeeName ?? 'Empleado'}
                  </span>
                  <p className="mb-0 small mt-1" style={{ whiteSpace: 'pre-wrap' }}>{review.response}</p>
                </div>
                {isEmployee && (
                  <div className="d-flex gap-1 flex-shrink-0">
                    {onEditResponse && (
                      <button type="button" className="btn btn-sm btn-outline-secondary" title="Editar respuesta" onClick={handleUpsertResponse}>
                        <i className="bi bi-pencil"></i>
                      </button>
                    )}
                    {onDeleteResponse && (
                      <button type="button" className="btn btn-sm btn-outline-danger" title="Eliminar respuesta" onClick={handleDeleteResponse}>
                        <i className="bi bi-trash"></i>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            isEmployee && onAddResponse && (
              <button type="button" className="btn btn-sm btn-outline-primary w-100" onClick={handleUpsertResponse}>
                <i className="bi bi-reply me-1"></i>Responder
              </button>
            )
          )}
        </div>

      </div>
    </div>
  );
}

