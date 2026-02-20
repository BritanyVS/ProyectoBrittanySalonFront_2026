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
    if (!selectedId)              e.employee = 'Selecciona el empleado que te atendio.';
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

    setLoading(true);
    try {
      await createReview({
        clientId: user.id,
        employeeId: selectedEmployee!.employeeId,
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
  const [comment, setComment]             = useState('');
  const [loading, setLoading]             = useState(false);
  const [employees, setEmployees]         = useState<Employee[]>([]);
  const [selectedEmployee, setSelected]   = useState<Employee | null>(null);
  const [empSearch, setEmpSearch]         = useState('');
  const [showDropdown, setShowDropdown]   = useState(false);
  const [errors, setErrors]               = useState<Record<string, string>>({});

  const { user } = useAuth();

  // Load active employees once
  useEffect(() => {
    EmployeeService.getAllEmployees()
      .then(list => setEmployees(list.filter(e => e.isActive !== false)))
      .catch(() => {/* silently fail – non-critical */});
  }, []);

  const filteredEmployees = employees.filter(e =>
    e.name.toLowerCase().includes(empSearch.toLowerCase()) ||
    (e.specialty || '').toLowerCase().includes(empSearch.toLowerCase())
  );

  function validate(): boolean {
    const newErrors: Record<string, string> = {};
    if (rating === 0) newErrors.rating = 'Selecciona una calificación con estrellas.';
    if (!comment.trim()) newErrors.comment = 'El comentario no puede estar vacío.';
    if (comment.trim().length < 10) newErrors.comment = 'El comentario debe tener al menos 10 caracteres.';
    if (comment.trim().length > 500) newErrors.comment = 'El comentario no puede superar los 500 caracteres.';
    if (!selectedEmployee) newErrors.employee = 'Debes seleccionar el empleado que te atendió.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!user) {
      await AlertService.error('Sesión requerida', 'Inicia sesión como cliente para dejar una reseña.');
      return;
    }

    if (!validate()) {
      await AlertService.error('Campos incompletos', 'Por favor corrige los errores antes de enviar.');
      return;
    }

    const confirmed = await AlertService.confirm(
      '¿Enviar reseña?',
      `Calificación: ${rating} ⭐  •  Empleado: ${selectedEmployee!.name}`,
      'Sí, enviar',
      'Cancelar'
    );
    if (!confirmed) return;

    setLoading(true);
    try {
      const payload = {
        clientId: user.id,
        employeeId: selectedEmployee!.employeeId,
        comment: comment.trim(),
        rating,
      } as ReviewCreateDto;

      await createReview(payload);

      await AlertService.success('¡Reseña enviada!', 'Gracias por compartir tu experiencia.', 3000);

      // reset
      setRating(0);
      setComment('');
      setSelected(null);
      setEmpSearch('');
      setErrors({});
    } catch (err: any) {
      const msg = err?.errors?.join(', ') || err?.message || 'No se pudo enviar la reseña.';
      await AlertService.error('Error al enviar', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>

      {/* Selección de empleado */}
      <div className="mb-3 position-relative">
        <label className="form-label fw-semibold">
          <i className="bi bi-person-badge me-1" />
          ¿Quién te atendió?
        </label>

        {selectedEmployee ? (
          <div
            className="d-flex align-items-center gap-2 p-2 rounded border"
            style={{ background: '#fff8f0', cursor: 'pointer' }}
            onClick={() => { setSelected(null); setEmpSearch(''); }}
            title="Haz clic para cambiar"
          >
            {selectedEmployee.imageUrl ? (
              <img
                src={selectedEmployee.imageUrl.startsWith('http') ? selectedEmployee.imageUrl : `${BACKEND_URL}${selectedEmployee.imageUrl}`}
                alt={selectedEmployee.name}
                style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: '#6b4423', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700, fontSize: 16,
              }}>
                {selectedEmployee.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div className="fw-semibold" style={{ color: '#2c1810' }}>{selectedEmployee.name}</div>
              {selectedEmployee.specialty && (
                <small className="text-muted">{selectedEmployee.specialty}</small>
              )}
            </div>
            <i className="bi bi-x-circle text-secondary ms-auto" />
          </div>
        ) : (
          <>
            <input
              type="text"
              className={`form-control ${errors.employee ? 'is-invalid' : ''}`}
              placeholder="Escribe el nombre del empleado…"
              value={empSearch}
              onChange={e => { setEmpSearch(e.target.value); setShowDropdown(true); }}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              autoComplete="off"
            />
            {errors.employee && <div className="invalid-feedback">{errors.employee}</div>}

            {showDropdown && filteredEmployees.length > 0 && (
              <ul
                className="list-group position-absolute w-100 shadow"
                style={{ zIndex: 999, maxHeight: 220, overflowY: 'auto', top: '100%' }}
              >
                {filteredEmployees.map(emp => (
                  <li
                    key={emp.employeeId}
                    className="list-group-item list-group-item-action d-flex align-items-center gap-2 py-2"
                    style={{ cursor: 'pointer' }}
                    onMouseDown={() => { setSelected(emp); setEmpSearch(''); setShowDropdown(false); setErrors(prev => ({ ...prev, employee: '' })); }}
                  >
                    {emp.imageUrl ? (
                      <img
                        src={emp.imageUrl.startsWith('http') ? emp.imageUrl : `${BACKEND_URL}${emp.imageUrl}`}
                        alt={emp.name}
                        style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div style={{
                        width: 36, height: 36, borderRadius: '50%',
                        background: '#6b4423', color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700,
                      }}>
                        {emp.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="fw-semibold small">{emp.name}</div>
                      {emp.specialty && <div className="text-muted" style={{ fontSize: 11 }}>{emp.specialty}</div>}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {showDropdown && empSearch.length > 0 && filteredEmployees.length === 0 && (
              <div className="text-muted small mt-1">No se encontraron empleados.</div>
            )}
          </>
        )}
      </div>

      {/* Calificación con estrellas */}
      <div className="mb-3">
        <label className="form-label fw-semibold d-block">
          <i className="bi bi-star-fill me-1 text-warning" />
          Calificación
        </label>
        <StarRating value={rating} onChange={v => { setRating(v); setErrors(prev => ({ ...prev, rating: '' })); }} size="lg" ariaLabel="Selecciona una calificación" />
        <small className="text-muted ms-2">{rating > 0 ? `${rating} ${rating === 1 ? 'estrella' : 'estrellas'}` : 'Selecciona'}</small>
        {errors.rating && <div className="text-danger small mt-1">{errors.rating}</div>}
      </div>

      {/* Comentario */}
      <div className="mb-3">
        <label className="form-label fw-semibold">
          <i className="bi bi-chat-left-text me-1" />
          Tu opinión
        </label>
        <textarea
          className={`form-control ${errors.comment ? 'is-invalid' : ''}`}
          value={comment}
          onChange={e => { setComment(e.target.value); setErrors(prev => ({ ...prev, comment: '' })); }}
          rows={3}
          maxLength={500}
          placeholder="Cuéntanos tu experiencia (mínimo 10 caracteres)…"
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
          ? <><span className="spinner-border spinner-border-sm me-2" />Enviando…</>
          : <><i className="bi bi-send me-2" />Enviar reseña</>}
      </button>
    </form>
  );
}

