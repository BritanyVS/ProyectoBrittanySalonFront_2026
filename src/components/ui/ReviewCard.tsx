"use client";

import React from 'react';
import Swal from 'sweetalert2';
import { Review } from '@/models/Review';
import styles from './ReviewCard.module.css';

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
    const starSvg = (filled: boolean) =>
      `<svg width="28" height="28" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 .587l3.668 7.431 8.2 1.192-5.934 5.786 1.402 8.17L12 18.896l-7.336 3.87 1.402-8.17L.132 9.21l8.2-1.192L12 .587z"/></svg>`;

    const { value, isConfirmed } = await Swal.fire({
      title: 'Editar reseña',
      html: `
        <div class="text-start mb-3">
          <label class="form-label fw-semibold">Comentario</label>
          <textarea id="sw-comment" class="form-control" rows="3" maxlength="500">${review.comment ?? ''}</textarea>
        </div>
        <div class="text-start">
          <label class="form-label fw-semibold d-block mb-1">Calificación</label>
          <div id="sw-stars" style="display:inline-flex;gap:6px;cursor:pointer;">
            ${[1, 2, 3, 4, 5].map(i =>
              `<span data-star="${i}" style="color:${i <= review.rating ? '#f6b93b' : '#cbd5e1'};line-height:1;">${starSvg(i <= review.rating)}</span>`
            ).join('')}
          </div>
          <input type="hidden" id="sw-rating" value="${review.rating}" />
        </div>`,
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#6b4423',
      cancelButtonColor: '#6c757d',
      didOpen: (popup) => {
        const stars = Array.from(popup.querySelectorAll<HTMLElement>('#sw-stars [data-star]'));
        const ratingInput = popup.querySelector<HTMLInputElement>('#sw-rating')!;
        const paintStars = (val: number) => {
          stars.forEach(s => {
            const n = parseInt(s.dataset.star!);
            const filled = n <= val;
            s.style.color = filled ? '#f6b93b' : '#cbd5e1';
            s.innerHTML = starSvg(filled);
          });
        };
        stars.forEach(star => {
          star.style.cursor = 'pointer';
          star.addEventListener('click', () => {
            const v = parseInt(star.dataset.star!);
            ratingInput.value = String(v);
            paintStars(v);
          });
          star.addEventListener('mouseenter', () => paintStars(parseInt(star.dataset.star!)));
          star.addEventListener('mouseleave', () => paintStars(parseInt(ratingInput.value)));
        });
      },
      preConfirm: () => {
        const comment = (document.getElementById('sw-comment') as HTMLTextAreaElement).value.trim();
        const rating  = parseInt((document.getElementById('sw-rating') as HTMLInputElement).value);
        if (!comment) { Swal.showValidationMessage('El comentario no puede estar vacío'); return false; }
        if (comment.length < 10) { Swal.showValidationMessage('Mínimo 10 caracteres'); return false; }
        if (isNaN(rating) || rating < 1 || rating > 5) { Swal.showValidationMessage('Selecciona una calificación'); return false; }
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
    <div className={styles.card}>

      {/* Quote badge */}
      <div className={styles.quoteBadge}>
        <span className={styles.quoteBadgeInner}>“”</span>
      </div>

      {/* Stars + action buttons for own review */}
      <div className={styles.topRow}>
        <div className={styles.starsRow}>
          {[1,2,3,4,5].map(i => (
            <i key={i}
              className={i <= review.rating
                ? `bi bi-star-fill ${styles.starFilled}`
                : `bi bi-star ${styles.starEmpty}`}
            />
          ))}
        </div>
        {isOwnReview && (
          <div className={styles.actionGroup}>
            {onEditComment && (
              <button type="button" className={styles.actionBtn} title="Editar reseña" onClick={handleEditComment}>
                <i className="bi bi-pencil" />
              </button>
            )}
            {onDeleteReview && (
              <button type="button" className={`${styles.actionBtn} ${styles.actionBtnDanger}`} title="Eliminar reseña" onClick={handleDeleteReview}>
                <i className="bi bi-trash" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Comment */}
      <p className={styles.comment}>
        &ldquo;{review.comment}&rdquo;
      </p>

      {/* Image (optional) */}
      {resolveImg(review.imageUrl) && (
        <img src={resolveImg(review.imageUrl)!} alt="resena" className={styles.reviewImg} />
      )}

      {/* Footer: avatar + name + employee */}
      <div className={styles.footer}>
        {resolveImg(review.clientImageUrl) ? (
          <img
            src={resolveImg(review.clientImageUrl)!}
            alt={clientName}
            className={styles.avatarImg}
            onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
        ) : (
          <div className={styles.avatarInitials}>{initials}</div>
        )}
        <div className={styles.authorInfo}>
          <div className={styles.authorName}>{clientName}</div>
          {review.employeeName && (
            <div className={styles.authorEmployee}>{review.employeeName}</div>
          )}
          <div className={styles.authorDate}>{date}</div>
        </div>
      </div>

      {/* Response thread */}
      {(review.response || (isMentionedEmployee && onAddResponse)) && (
        <div className={styles.responseSection}>
          {review.response ? (
            <div className={styles.responseBubble}>
              <div className={styles.responseBubbleInner}>
                <div className={styles.responseContent}>
                  {resolveImg(review.employeeImageUrl) ? (
                    <img
                      src={resolveImg(review.employeeImageUrl)!}
                      alt={review.employeeName ?? 'Empleado'}
                      className={styles.responseAvatarImg}
                      onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                    />
                  ) : (
                    <div className={styles.responseAvatarInitials}>
                      {(review.employeeName ?? 'E').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className={styles.responseText}>
                    <span className={styles.responseAuthor}>{review.employeeName ?? 'Empleado'}</span>
                    <p className={styles.responseBody}>{review.response}</p>
                  </div>
                </div>
                {isMentionedEmployee && (
                  <div className={styles.responseActions}>
                    {onEditResponse && (
                      <button type="button" className={styles.actionBtn} title="Editar respuesta" onClick={handleUpsertResponse}>
                        <i className="bi bi-pencil" />
                      </button>
                    )}
                    {onDeleteResponse && (
                      <button type="button" className={`${styles.actionBtn} ${styles.actionBtnDanger}`} title="Eliminar respuesta" onClick={handleDeleteResponse}>
                        <i className="bi bi-trash" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            isMentionedEmployee && onAddResponse && (
              <button type="button" className={styles.replyBtn} onClick={handleUpsertResponse}>
                <i className="bi bi-reply me-1" />
                Responder
              </button>
            )
          )}
        </div>
      )}

    </div>
  );
}

