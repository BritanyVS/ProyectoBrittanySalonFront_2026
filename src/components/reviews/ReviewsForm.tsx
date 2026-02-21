"use client";

import React, { useState, useEffect } from 'react';
import { ReviewCreateDto } from '@/models/Review';
import { Employee } from '@/models/Employee';
import { EmployeeService } from '@/services/employee.service';
import { useAuth } from '@/hooks/useAuth';
import { AlertService } from '@/components/common/AlertService';
import StarRating from '@/components/ui/StarRating';
import styles from './ReviewsForm.module.css';

type Props = {
  createReview: (dto: ReviewCreateDto) => Promise<any>;
};

const BACKEND_URL =
  (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5268/api').replace('/api', '');

function avatarUrl(emp: Employee): string | null {
  if (!emp.imageUrl) return null;
  return emp.imageUrl.startsWith('http') ? emp.imageUrl : `${BACKEND_URL}${emp.imageUrl}`;
}

const RATING_LABELS: Record<number, { text: string; color: string }> = {
  1: { text: 'Malo',        color: '#e74c3c' },
  2: { text: 'Regular',     color: '#e67e22' },
  3: { text: 'Bueno',       color: '#f39c12' },
  4: { text: 'Muy bueno',   color: '#27ae60' },
  5: { text: '¡Excelente!', color: '#16a085' },
};

export default function ReviewsForm({ createReview }: Props) {
  const [rating, setRating]       = useState<number>(0);
  const [comment, setComment]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [empLoading, setEmpLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string>('');
  const [errors, setErrors]       = useState<Record<string, string>>({});
  const [commentFocused, setCommentFocused] = useState(false);

  const { user } = useAuth();
  const selectedEmployee = employees.find(e => String(e.employeeId) === selectedId) ?? null;

  // How many of the 3 steps are complete (for the progress bar)
  const stepsComplete = [!!selectedId, rating > 0, comment.trim().length >= 10].filter(Boolean).length;
  const progressPct   = Math.round((stepsComplete / 3) * 100);

  useEffect(() => {
    setEmpLoading(true);
    EmployeeService.getAllEmployees()
      .then(list => setEmployees(list.filter(e => e.isActive !== false)))
      .catch(() => setEmployees([]))
      .finally(() => setEmpLoading(false));
  }, []);

  function validate(): boolean {
    const e: Record<string, string> = {};
    const empId = selectedEmployee?.employeeId;
    if (!selectedId || !selectedEmployee || typeof empId !== 'number' || !Number.isFinite(empId))
      e.employee = 'Selecciona el empleado que te atendio.';
    if (rating === 0)
      e.rating = 'Selecciona una calificacion con estrellas.';
    if (!comment.trim())
      e.comment = 'El comentario no puede estar vacio.';
    else if (comment.trim().length < 10)
      e.comment = 'El comentario debe tener al menos 10 caracteres.';
    else if (comment.trim().length > 500)
      e.comment = 'El comentario no puede superar los 500 caracteres.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!user) {
      await AlertService.error('Sesion requerida', 'Inicia sesion como cliente para dejar una resena.');
      return;
    }
    if (!validate()) {
      await AlertService.error('Campos incompletos', 'Por favor corrige los errores antes de enviar.');
      return;
    }
    const confirmed = await AlertService.confirm(
      'Enviar resena?',
      `Calificacion: ${rating} estrella(s)  -  Empleado: ${selectedEmployee!.name}`,
      'Si, enviar',
      'Cancelar',
    );
    if (!confirmed) return;

    const empId = selectedEmployee?.employeeId;
    if (!empId || typeof empId !== 'number' || !Number.isFinite(empId)) {
      await AlertService.error('Empleado invalido', 'No se pudo obtener el ID del empleado. Recarga la pagina e intenta de nuevo.');
      return;
    }

    setLoading(true);
    try {
      await createReview({ clientId: user.id, employeeId: empId, comment: comment.trim(), rating } as ReviewCreateDto);
      await AlertService.success('Resena enviada', 'Gracias por compartir tu experiencia.', 3000);
      setRating(0); setComment(''); setSelectedId(''); setErrors({});
    } catch (err: any) {
      const msg = err?.errors?.join(', ') || err?.message || 'No se pudo enviar la resena.';
      await AlertService.error('Error al enviar', msg);
    } finally {
      setLoading(false);
    }
  }

  const charPct    = Math.min((comment.length / 500) * 100, 100);
  const charColor  = comment.length > 450 ? '#e74c3c' : comment.length > 350 ? '#e67e22' : '#6b4423';

  return (
    <div className={styles.rfCard}>

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className={styles.rfHeader}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" className={styles.rfHeaderIcon} aria-hidden="true">
          <path d="M12 .587l3.668 7.431 8.2 1.192-5.934 5.786 1.402 8.17L12 18.896l-7.336 3.87 1.402-8.17L.132 9.21l8.2-1.192L12 .587z"/>
        </svg>
        Deja tu reseña
      </div>

      {/* ── Progress bar ───────────────────────────────────────────── */}
      <div className={styles.rfProgressTrack} aria-label={`Progreso: ${stepsComplete} de 3 pasos`}>
        <div className={styles.rfProgressFill} style={{ width: `${progressPct}%` }} />
      </div>
      <div className={styles.rfProgressLabels}>
        {['Empleado', 'Calificación', 'Comentario'].map((label, idx) => (
          <span
            key={label}
            className={`${styles.rfProgressStep}${idx < stepsComplete ? ` ${styles.rfProgressStepDone}` : ''}`}
          >
            <span className={styles.rfProgressDot}>{idx < stepsComplete ? '✓' : idx + 1}</span>
            {label}
          </span>
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate className={styles.rfBody}>

        {/* ── Step 1 – Employee ──────────────────────────────────────── */}
        <div className={`${styles.rfSection}${errors.employee ? ` ${styles.rfSectionError}` : ''}`}>
          <div className={styles.rfStepHeader}>
            <span className={`${styles.rfStepBadge}${selectedId ? ` ${styles.rfStepBadgeDone}` : ''}`}>
              {selectedId ? '✓' : '1'}
            </span>
            <span className={styles.rfStepTitle}>¿Quién te atendió?</span>
          </div>

          {empLoading ? (
            <div className={styles.rfLoading}>
              <span className="spinner-border spinner-border-sm me-2" />
              Cargando empleados...
            </div>
          ) : employees.length === 0 ? (
            <div className={styles.rfEmpty}>No hay empleados disponibles.</div>
          ) : (
            <div className={styles.rfEmpGrid}>
              {employees.map(emp => {
                const isSelected = String(emp.employeeId) === selectedId;
                const av = avatarUrl(emp);
                return (
                  <button
                    key={emp.employeeId}
                    type="button"
                    className={`${styles.rfEmpCard}${isSelected ? ` ${styles.rfEmpCardSelected}` : ''}`}
                    onClick={() => { setSelectedId(String(emp.employeeId)); setErrors(prev => ({ ...prev, employee: '' })); }}
                    aria-pressed={isSelected}
                  >
                    {av ? (
                      <img src={av} alt={emp.name} className={styles.rfEmpAvatar} />
                    ) : (
                      <div className={styles.rfEmpInitials}>
                        {emp.name.split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase()}
                      </div>
                    )}
                    <div className={styles.rfEmpName}>{emp.name}</div>
                    {emp.specialty && <div className={styles.rfEmpSpecialty}>{emp.specialty}</div>}
                    {isSelected && <div className={styles.rfEmpCheck}>✓</div>}
                  </button>
                );
              })}
            </div>
          )}

          {errors.employee && (
            <div className={`${styles.rfErrorMsg} ${styles.rfErrorShake}`}>{errors.employee}</div>
          )}
        </div>

        {/* ── Step 2 – Rating ─────────────────────────────────────────── */}
        <div className={`${styles.rfSection}${errors.rating ? ` ${styles.rfSectionError}` : ''}`}>
          <div className={styles.rfStepHeader}>
            <span className={`${styles.rfStepBadge}${rating > 0 ? ` ${styles.rfStepBadgeDone}` : ''}`}>
              {rating > 0 ? '✓' : '2'}
            </span>
            <span className={styles.rfStepTitle}>Calificación</span>
          </div>

          <div className={styles.rfStarsWrapper}>
            <StarRating
              value={rating}
              onChange={v => { setRating(v); setErrors(prev => ({ ...prev, rating: '' })); }}
              size="lg"
              ariaLabel="Selecciona una calificacion"
            />
            <span
              className={styles.rfRatingLabel}
              style={{ color: rating > 0 ? RATING_LABELS[rating].color : '#aaa' }}
            >
              {rating > 0 ? RATING_LABELS[rating].text : 'Sin seleccionar'}
            </span>
          </div>

          {errors.rating && (
            <div className={`${styles.rfErrorMsg} ${styles.rfErrorShake}`}>{errors.rating}</div>
          )}
        </div>

        {/* ── Step 3 – Comment ─────────────────────────────────────────── */}
        <div className={`${styles.rfSection}${errors.comment ? ` ${styles.rfSectionError}` : ''}`}>
          <div className={styles.rfStepHeader}>
            <span className={`${styles.rfStepBadge}${comment.trim().length >= 10 ? ` ${styles.rfStepBadgeDone}` : ''}`}>
              {comment.trim().length >= 10 ? '✓' : '3'}
            </span>
            <span className={styles.rfStepTitle}>Tu opinión</span>
          </div>

          <div className={[
            styles.rfTextareaWrap,
            commentFocused ? styles.rfTextareaWrapFocused : '',
            errors.comment  ? styles.rfTextareaWrapError  : '',
          ].filter(Boolean).join(' ')}>
            <textarea
              className={styles.rfTextarea}
              value={comment}
              onChange={e => { setComment(e.target.value); setErrors(prev => ({ ...prev, comment: '' })); }}
              onFocus={() => setCommentFocused(true)}
              onBlur={() => setCommentFocused(false)}
              rows={4}
              maxLength={500}
              placeholder="Cuéntanos tu experiencia (mínimo 10 caracteres)..."
            />
          </div>

          <div className={styles.rfCharBarTrack}>
            <div className={styles.rfCharBarFill} style={{ width: `${charPct}%`, background: charColor }} />
          </div>
          <div className={styles.rfCharCount} style={{ color: charColor }}>
            {comment.length} / 500
          </div>

          {errors.comment && (
            <div className={`${styles.rfErrorMsg} ${styles.rfErrorShake}`}>{errors.comment}</div>
          )}
        </div>

        {/* ── Submit ────────────────────────────────────────────────────── */}
        <button type="submit" className={styles.rfSubmit} disabled={loading}>
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" />
              Enviando...
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="me-2" aria-hidden="true">
                <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
              Enviar reseña
            </>
          )}
          <span className={styles.rfSubmitShine} aria-hidden="true" />
        </button>

      </form>
    </div>
  );
}
