"use client";

import React from 'react';
import Swal from 'sweetalert2';
import { Review } from '@/models/Review';

const BACKEND_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5268/api').replace('/api', '');

function resolveImg(url?: string | null): string | null {
  if (!url) return null;
  return url.startsWith('http') ? url : `${BACKEND_URL}${url}`;
}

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
  const isOwnReview        = currentUserRole === 'CLIENT' && currentUserId === review.clientId;
  const isEmployee         = currentUserRole === 'EMPLOYEE';
  // Solo el empleado mencionado en la reseña puede responder/editar/borrar respuesta
  const isMentionedEmployee = isEmployee && currentUserId != null && currentUserId === review.employeeId;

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

  /* ── Figma card design ──────────────────────────────────────────────── */
  const cardStyle: React.CSSProperties = {
    position: 'relative',
    background: '#ffffff',
    border: '1px solid #f0ddd4',
    borderRadius: 14,
    padding: '28px 24px 24px',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
  };

  // Quote badge — dark circle top-right overlapping border
  const badgeStyle: React.CSSProperties = {
    position: 'absolute',
    top: -20,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: '50%',
    background: '#3d2310',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontSize: 20,
    lineHeight: 1,
    letterSpacing: -2,
    fontFamily: 'Georgia, serif',
    userSelect: 'none',
    zIndex: 1,
  };

  return (
    <div style={cardStyle}>

      {/* Quote badge */}
      <div style={badgeStyle}>
        <span style={{ position: 'relative', top: 3 }}>“”</span>
      </div>

      {/* Stars + action buttons for own review */}
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div style={{ display: 'flex', gap: 4 }}>
          {[1,2,3,4,5].map(i => (
            <i key={i}
              className={i <= review.rating ? 'bi bi-star-fill' : 'bi bi-star'}
              style={{ color: i <= review.rating ? '#f5b120' : '#ddd', fontSize: 18 }}
            />
          ))}
        </div>
        {isOwnReview && (
          <div className="d-flex gap-1">
            {onEditComment && (
              <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-1" title="Editar reseña" onClick={handleEditComment}>
                <i className="bi bi-pencil" style={{ fontSize: 13 }}></i>
              </button>
            )}
            {onDeleteReview && (
              <button type="button" className="btn btn-sm btn-outline-danger py-0 px-1" title="Eliminar reseña" onClick={handleDeleteReview}>
                <i className="bi bi-trash" style={{ fontSize: 13 }}></i>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Comment */}
      <p style={{ color: '#3a2010', fontSize: 15, lineHeight: 1.65, flex: 1, marginBottom: 20 }}>
        &ldquo;{review.comment}&rdquo;
      </p>

      {/* Image (optional) */}
      {resolveImg(review.imageUrl) && (
        <img src={resolveImg(review.imageUrl)!} alt="resena" style={{ width: '100%', maxHeight: 140, objectFit: 'cover', borderRadius: 8, marginBottom: 16 }} />
      )}

      {/* Footer: avatar + name + employee */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* Client avatar */}
        {resolveImg(review.clientImageUrl) ? (
          <img
            src={resolveImg(review.clientImageUrl)!}
            alt={clientName}
            style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
            onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
        ) : (
          <div style={{
            width: 48, height: 48, borderRadius: '50%', flexShrink: 0,
            background: '#6b4423', color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 17,
          }}>
            {initials}
          </div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, color: '#2c1810', fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {clientName}
          </div>
          {review.employeeName && (
            <div style={{ color: '#c9874f', fontSize: 13, fontWeight: 500 }}>{review.employeeName}</div>
          )}
          <div style={{ color: '#aaa', fontSize: 12 }}>{date}</div>
        </div>
      </div>

      {/* Response thread */}
      {(review.response || (isMentionedEmployee && onAddResponse)) && (
        <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #f0ddd4' }}>
          {review.response ? (
            <div style={{ background: '#fff8f0', borderRadius: 8, padding: '10px 12px' }}>
              <div className="d-flex align-items-start justify-content-between gap-2">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, flex: 1, minWidth: 0 }}>
                  {/* Employee avatar small */}
                  {resolveImg(review.employeeImageUrl) ? (
                    <img
                      src={resolveImg(review.employeeImageUrl)!}
                      alt={review.employeeName ?? 'Empleado'}
                      style={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, marginTop: 2 }}
                      onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                    />
                  ) : (
                    <div style={{
                      width: 30, height: 30, borderRadius: '50%', flexShrink: 0, marginTop: 2,
                      background: '#6b4423', color: '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 700, fontSize: 12,
                    }}>
                      {(review.employeeName ?? 'E').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: '#6b4423' }}>
                      {review.employeeName ?? 'Empleado'}
                    </span>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#3a2010', whiteSpace: 'pre-wrap' }}>{review.response}</p>
                  </div>
                </div>
                {isMentionedEmployee && (
                  <div className="d-flex gap-1 flex-shrink-0">
                    {onEditResponse && (
                      <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-1" title="Editar respuesta" onClick={handleUpsertResponse}>
                        <i className="bi bi-pencil" style={{ fontSize: 12 }}></i>
                      </button>
                    )}
                    {onDeleteResponse && (
                      <button type="button" className="btn btn-sm btn-outline-danger py-0 px-1" title="Eliminar respuesta" onClick={handleDeleteResponse}>
                        <i className="bi bi-trash" style={{ fontSize: 12 }}></i>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            isMentionedEmployee && onAddResponse && (
              <button type="button"
                style={{ width: '100%', background: 'transparent', border: '1px dashed #c9874f', borderRadius: 8,
                  color: '#c9874f', padding: '7px 0', fontSize: 13, cursor: 'pointer' }}
                onClick={handleUpsertResponse}>
                <i className="bi bi-reply me-1"></i>Responder
              </button>
            )
          )}
        </div>
      )}

    </div>
  );
}

