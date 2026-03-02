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
        const allowedStatuses = ["Completada", "Completada con saldo pendiente", "Finalizada"];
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
            <div className="card shadow-sm border-warning">
              <div className="card-header bg-warning text-dark">
                <h3 className="card-title mb-0">No puedes dejar una reseña</h3>
              </div>
              <div className="card-body text-center py-5">
                <p className="fs-5 mb-3">
                  Solo puedes dejar una reseña si tienes al menos una cita en alguno de estos estados:
                </p>
                <ul className="list-unstyled mb-3">
                  <li><span className="badge bg-success me-2">Completada</span> El servicio fue realizado.</li>
                  <li className="mt-2"><span className="badge bg-warning text-dark me-2">Completada con saldo pendiente</span> El servicio fue realizado pero aún tienes un saldo pendiente.</li>
                  <li className="mt-2"><span className="badge bg-primary me-2">Finalizada</span> El servicio fue realizado y el pago está completo.</li>
                </ul>
                <p className="text-muted">
                  Agenda y completa tu primera cita para poder compartir tu experiencia.
                </p>
                <a href="/appointment/create" className="btn btn-primary mt-2">
                  Agendar una cita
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
