"use client";

import { useState, FormEvent, ChangeEvent } from "react";
import { ReviewCreateDto } from "@/models/Review";
import reviewService from "@/services/reviewService";
import StarRating from "@/components/ui/StarRating";
import { AlertService } from "@/components/common/AlertService";
import 'bootstrap/dist/css/bootstrap.min.css';

interface ReviewFormProps {
  onSuccess?: (msg?: string) => void;
}

export default function ReviewForm({ onSuccess }: ReviewFormProps) {
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState<string>("");
  const [clientId, setClientId] = useState<number | null>(null);
  const [clientName, setClientName] = useState<string>("");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState<{[k:string]: boolean}>({});
  const [validationErrors, setValidationErrors] = useState<{[k:string]: string}>({});

  const validate = () => {
    const errors: {[k:string]: string} = {};
    if (!rating || rating < 1 || rating > 5) errors.rating = 'La calificación es obligatoria (1-5)';
    if (!comment || comment.trim().length === 0) errors.comment = 'El comentario es obligatorio';
    if (comment && comment.length > 255) errors.comment = 'El comentario no puede exceder 255 caracteres';
    if (!clientId || clientId <= 0) errors.clientId = 'El ID del cliente es obligatorio';
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ rating: true, comment: true, clientId: true });

    if (!validate()) {
      await AlertService.error('Error de validación', 'Por favor corrige los campos obligatorios');
      return;
    }

    const dto: ReviewCreateDto = {
      comment: comment.trim(),
      rating,
      clientId: clientId as number,
    };

    setLoading(true);
    try {
      await reviewService.create(dto);
      await AlertService.success('¡Gracias!', 'Reseña enviada correctamente');
      onSuccess?.('Reseña enviada');
      // reset
      setRating(0);
      setComment('');
      setClientId(null);
      setClientName('');
      setImageUrl('');
      setTouched({});
      setValidationErrors({});
    } catch (err: any) {
      const message = err?.message || 'Error al enviar la reseña';
      await AlertService.error('Error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow-sm">
            <div className="card-header card-header-pink">
              <h3 className="card-title mb-0">Deja tu reseña</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label className="form-label">Calificación <span className="text-danger">*</span></label>
                  <div>
                    <StarRating value={rating} onChange={(v) => { setRating(v); setTouched((t) => ({...t, rating:true})); }} ariaLabel="Calificación" />
                    {touched.rating && validationErrors.rating && <div className="text-danger small">{validationErrors.rating}</div>}
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="comment" className="form-label">Comentario <span className="text-danger">*</span></label>
                  <textarea
                    id="comment"
                    className={`form-control ${touched.comment && validationErrors.comment ? 'is-invalid' : ''}`}
                    rows={4}
                    value={comment}
                    onChange={(e) => { setComment(e.target.value); setTouched((t) => ({...t, comment:true})); }}
                    maxLength={255}
                  />
                  {touched.comment && validationErrors.comment && <div className="invalid-feedback d-block">{validationErrors.comment}</div>}
                </div>

                <div className="mb-3">
                  <label htmlFor="clientId" className="form-label">ID Cliente <span className="text-danger">*</span></label>
                  <input
                    id="clientId"
                    type="number"
                    className={`form-control ${touched.clientId && validationErrors.clientId ? 'is-invalid' : ''}`}
                    value={clientId ?? ''}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setClientId(e.target.value ? parseInt(e.target.value) : null)}
                    onBlur={() => setTouched((t) => ({...t, clientId:true}))}
                  />
                  {touched.clientId && validationErrors.clientId && <div className="invalid-feedback d-block">{validationErrors.clientId}</div>}
                </div>

                <div className="mb-3">
                  <label htmlFor="clientName" className="form-label">Nombre (opcional)</label>
                  <input id="clientName" type="text" className="form-control" value={clientName} onChange={(e) => setClientName(e.target.value)} />
                </div>

                <div className="mb-3">
                  <label htmlFor="imageUrl" className="form-label">Imagen (URL opcional)</label>
                  <input id="imageUrl" type="url" className="form-control" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
                </div>

                <div className="d-flex justify-content-end">
                  <button className="btn btn-secondary me-2" type="reset" onClick={() => { setRating(0); setComment(''); setClientId(null); setClientName(''); setImageUrl(''); setTouched({}); setValidationErrors({}); }}>Limpiar</button>
                  <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Enviando...' : 'Enviar reseña'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
