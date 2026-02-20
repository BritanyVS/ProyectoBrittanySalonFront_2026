"use client";

import React, { useState, useEffect } from 'react';
import { ReviewCreateDto } from '@/models/Review';
import { Employee } from '@/models/Employee';
import { EmployeeService } from '@/services/employee.service';
import { useAuth } from '@/hooks/useAuth';
import { AlertService } from '@/components/common/AlertService';
import StarRating from '@/components/ui/StarRating';

type Props = {
  createReview: (dto: ReviewCreateDto) => Promise<any>;
};

const BACKEND_URL =
  (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5268/api').replace('/api', '');

function avatarUrl(emp: Employee): string | null {
  if (!emp.imageUrl) return null;
  return emp.imageUrl.startsWith('http') ? emp.imageUrl : `${BACKEND_URL}${emp.imageUrl}`;
}

export default function ReviewsForm({ createReview }: Props) {
  const [rating, setRating]             = useState<number>(0);
  const [comment, setComment]           = useState('');
  const [loading, setLoading]           = useState(false);
  const [employees, setEmployees]       = useState<Employee[]>([]);
  const [empLoading, setEmpLoading]     = useState(true);
  const [selectedId, setSelectedId]     = useState<string>('');
  const [errors, setErrors]             = useState<Record<string, string>>({});

  const { user } = useAuth();

  const selectedEmployee = employees.find(e => String(e.employeeId) === selectedId) ?? null;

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
    if (rating === 0)             e.rating   = 'Selecciona una calificacion con estrellas.';
    if (!comment.trim())          e.comment  = 'El comentario no puede estar vacio.';
    else if (comment.trim().length < 10)  e.comment = 'El comentario debe tener al menos 10 caracteres.';
    else if (comment.trim().length > 500) e.comment = 'El comentario no puede superar los 500 caracteres.';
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

    // Guard: never let an undefined/NaN employeeId reach the backend
    const empId = selectedEmployee?.employeeId;
    if (!empId || typeof empId !== 'number' || !Number.isFinite(empId)) {
      await AlertService.error(
        'Empleado invalido',
        'No se pudo obtener el ID del empleado. Recarga la pagina e intenta de nuevo.',
      );
      return;
    }

    setLoading(true);
    try {
      await createReview({
        clientId: user.id,
        employeeId: empId,
        comment: comment.trim(),
        rating,
      } as ReviewCreateDto);
      await AlertService.success('Resena enviada', 'Gracias por compartir tu experiencia.', 3000);
      setRating(0); setComment(''); setSelectedId(''); setErrors({});
    } catch (err: any) {
      const msg = err?.errors?.join(', ') || err?.message || 'No se pudo enviar la resena.';
      await AlertService.error('Error al enviar', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>

      {/* Selector de empleado */}
      <div className="mb-3">
        <label className="form-label fw-semibold">
          <i className="bi bi-person-badge me-1"></i>
          Quien te atendio?
        </label>

        {empLoading ? (
          <div className="text-muted small"><span className="spinner-border spinner-border-sm me-1"></span>Cargando empleados...</div>
        ) : employees.length === 0 ? (
          <div className="text-muted small">No hay empleados disponibles.</div>
        ) : (
          <select
            className={`form-select ${errors.employee ? 'is-invalid' : ''}`}
            value={selectedId}
            onChange={e => { setSelectedId(e.target.value); setErrors(prev => ({ ...prev, employee: '' })); }}
          >
            <option value="">-- Selecciona un empleado --</option>
            {employees.map(emp => (
              <option key={emp.employeeId} value={String(emp.employeeId)}>
                {emp.name}{emp.specialty ? ` - ${emp.specialty}` : ''}
              </option>
            ))}
          </select>
        )}
        {errors.employee && <div className="invalid-feedback d-block">{errors.employee}</div>}

        {/* Avatar del empleado seleccionado */}
        {selectedEmployee && (
          <div className="d-flex align-items-center gap-2 mt-2 p-2 rounded border" style={{ background: '#fff8f0' }}>
            {avatarUrl(selectedEmployee) ? (
              <img src={avatarUrl(selectedEmployee)!} alt={selectedEmployee.name}
                style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#6b4423', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                {selectedEmployee.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div className="fw-semibold small" style={{ color: '#2c1810' }}>{selectedEmployee.name}</div>
              {selectedEmployee.specialty && <div className="text-muted" style={{ fontSize: 11 }}>{selectedEmployee.specialty}</div>}
            </div>
          </div>
        )}
      </div>

      {/* Calificacion con estrellas */}
      <div className="mb-3">
        <label className="form-label fw-semibold d-block">
          <i className="bi bi-star-fill me-1 text-warning"></i>
          Calificacion
        </label>
        <StarRating
          value={rating}
          onChange={v => { setRating(v); setErrors(prev => ({ ...prev, rating: '' })); }}
          size="lg"
          ariaLabel="Selecciona una calificacion"
        />
        <small className="text-muted ms-2">
          {rating > 0 ? `${rating} ${rating === 1 ? 'estrella' : 'estrellas'}` : 'Sin seleccionar'}
        </small>
        {errors.rating && <div className="text-danger small mt-1">{errors.rating}</div>}
      </div>

      {/* Comentario */}
      <div className="mb-3">
        <label className="form-label fw-semibold">
          <i className="bi bi-chat-left-text me-1"></i>
          Tu opinion
        </label>
        <textarea
          className={`form-control ${errors.comment ? 'is-invalid' : ''}`}
          value={comment}
          onChange={e => { setComment(e.target.value); setErrors(prev => ({ ...prev, comment: '' })); }}
          rows={3}
          maxLength={500}
          placeholder="Cuentanos tu experiencia (minimo 10 caracteres)..."
        />
        <div className="d-flex justify-content-between">
          {errors.comment
            ? <div className="invalid-feedback d-block">{errors.comment}</div>
            : <span />}
          <small className="text-muted">{comment.length}/500</small>
        </div>
      </div>

      <button
        type="submit"
        className="btn btn-primary w-100"
        disabled={loading}
        style={{ background: '#6b4423', border: 'none' }}
      >
        {loading
          ? <><span className="spinner-border spinner-border-sm me-2"></span>Enviando...</>
          : <><i className="bi bi-send me-2"></i>Enviar resena</>}
      </button>
    </form>
  );
}
