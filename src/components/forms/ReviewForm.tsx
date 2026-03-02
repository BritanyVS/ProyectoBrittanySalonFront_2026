"use client";

import { useState, FormEvent, useEffect } from "react";
import { ReviewCreateDto } from "@/models/Review";
import reviewService from "@/services/reviewService";
import StarRating from "@/components/ui/StarRating";
import { AlertService } from "@/components/common/AlertService";
import { useAuth } from "@/hooks/useAuth";
import { AppointmentService } from "@/services/appointment.service";
import 'bootstrap/dist/css/bootstrap.min.css';

interface ReviewFormProps {
  onSuccess?: (msg?: string) => void;
}

export default function ReviewForm({ onSuccess }: ReviewFormProps) {
  const { user } = useAuth();
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState<string>("");
  const [clientId, setClientId] = useState<number | null>(null);
  const [clientName, setClientName] = useState<string>("");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState<{[k:string]: boolean}>({});
  const [validationErrors, setValidationErrors] = useState<{[k:string]: string}>({});
  const [hasAppointment, setHasAppointment] = useState<boolean | null>(null);
  const [checkingAppointments, setCheckingAppointments] = useState(true);

  useEffect(() => {
    if (!user) return;
    setClientId(user.id);
    setClientName(user.name ?? "");

    const checkAppointments = async () => {
      setCheckingAppointments(true);
      try {
        const appointments = await AppointmentService.getAppointmentsByClientId(user.id);
        const allowedStatuses = [ "Completada con saldo pendiente", "Confirmada con pago pendiente", "Finalizada"];
        const hasEligible = appointments.some((a) =>
          allowedStatuses.some(
            (s) => s.toLowerCase() === (a.appointmentStatus ?? "").toLowerCase()
          )
        );
        setHasAppointment(hasEligible);
      } catch {
        setHasAppointment(false);
      } finally {
        setCheckingAppointments(false);
      }
    };

    checkAppointments();
  }, [user]);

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

  if (checkingAppointments) {
    return (
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-8 text-center py-5">
            <div className="spinner-border text-primary" role="status" />
            <p className="mt-3 text-muted">Verificando tus citas...</p>
          </div>
        </div>
      </div>
    );
  }

  if (hasAppointment === false) {
    return (
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <div className="card shadow-sm">
              <div className="card-body text-center py-5">
                <div style={{ marginBottom: '1rem' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" fill="none" viewBox="0 0 24 24" stroke="#b8936a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 0 1-.923 1.785A5.969 5.969 0 0 0 6 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337Z" />
                  </svg>
                </div>
                <h4 className="mb-2">¡Tu opini&oacute;n nos importa!</h4>
                <p className="text-muted mb-4" style={{ maxWidth: 360, margin: '0 auto 1.5rem' }}>
                  Una vez que hayas vivido tu primera experiencia con nosotros,
                  podr&aacute;s contarnos c&oacute;mo te fue y ayudar a otros clientes a elegir.
                </p>
                <a href="/appointment/create" className="btn btn-primary">
                  Agenda tu primera cita
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow-sm">
            <div className="card-header card-header-pink">
              <h3 className="card-title mb-0">Deja tu rese&ntilde;a</h3>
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
                  <label htmlFor="imageUrl" className="form-label">Imagen (URL opcional)</label>
                  <input id="imageUrl" type="url" className="form-control" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
                </div>

                <div className="d-flex justify-content-end">
                  <button className="btn btn-secondary me-2" type="reset" onClick={() => { setRating(0); setComment(''); setImageUrl(''); setTouched({}); setValidationErrors({}); }}>Limpiar</button>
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
