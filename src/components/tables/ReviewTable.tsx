"use client";

import React, { useState } from "react";
import useReviews from "@/hooks/useReviews";
import StarRating from "@/components/ui/StarRating";
import { AlertService } from "@/components/common/AlertService";

interface EditModal {
  reviewId: number;
  rating: number;
  comment: string;
}

export default function ReviewTable() {
  const { reviews, loading, error, addResponse, deleteResponse, deleteReview, updateClient, fetchAll } = useReviews();
  const [editModal, setEditModal] = useState<EditModal | null>(null);

  const handleReply = async (reviewId: number) => {
    try {
      const employeeIdStr = window.prompt('Ingrese su ID de empleado (número)');
      if (!employeeIdStr) return;
      const employeeId = parseInt(employeeIdStr);
      if (Number.isNaN(employeeId) || employeeId <= 0) {
        await AlertService.error('Empleado inválido', 'ID de empleado no válido');
        return;
      }
      const response = window.prompt('Escribe la respuesta para la reseña:');
      if (!response || response.trim().length === 0) return;
      await addResponse(reviewId, { employeeId, response: response.trim() });
      await AlertService.success('Respuesta agregada', 'Respuesta enviada correctamente');
      await fetchAll();
    } catch (err: any) {
      await AlertService.error('Error', err?.message || 'No se pudo agregar la respuesta');
    }
  };

  const handleDeleteResponse = async (reviewId: number) => {
    try {
      const confirmed = await AlertService.confirm('Eliminar respuesta', '¿Eliminar la respuesta de esta reseña?', 'Sí, eliminar', 'Cancelar');
      if (!confirmed) return;
      await deleteResponse(reviewId);
      await AlertService.success('Eliminado', 'Respuesta eliminada');
      await fetchAll();
    } catch (err: any) {
      await AlertService.error('Error', err?.message || 'No se pudo eliminar la respuesta');
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    try {
      const confirmed = await AlertService.confirm('Eliminar reseña', '¿Eliminar esta reseña permanentemente?', 'Sí, eliminar', 'Cancelar');
      if (!confirmed) return;
      await deleteReview(reviewId);
      await AlertService.success('Eliminado', 'Reseña eliminada');
    } catch (err: any) {
      await AlertService.error('Error', err?.message || 'No se pudo eliminar la reseña');
    }
  };

  const handleEditClient = (reviewId: number, currentRating: number, currentComment?: string | null) => {
    setEditModal({ reviewId, rating: currentRating, comment: currentComment ?? '' });
  };

  const handleEditSave = async () => {
    if (!editModal) return;
    if (editModal.rating < 1 || editModal.rating > 5) {
      await AlertService.error('Calificación inválida', 'Selecciona entre 1 y 5 estrellas');
      return;
    }
    try {
      await updateClient(editModal.reviewId, { rating: editModal.rating, comment: editModal.comment });
      await AlertService.success('Actualizado', 'Reseña actualizada');
      setEditModal(null);
    } catch (err: any) {
      await AlertService.error('Error', err?.message || 'No se pudo actualizar la reseña');
    }
  };

  if (loading) return <div>Cargando rese&ntilde;as...</div>;
  if (error) return <div className="text-danger">Error cargando rese&ntilde;as</div>;

  return (
    <>
      <div className="table-responsive">
      <table className="table table-striped table-hover">
        <thead>
          <tr>
            <th>ID</th>
            <th>Cliente</th>
            <th>Calif.</th>
            <th>Comentario</th>
            <th>Imagen</th>
            <th>Respuesta</th>
            <th>Fecha</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {reviews.length === 0 && (
            <tr>
              <td colSpan={8}>No hay rese&ntilde;as registradas.</td>
            </tr>
          )}
          {reviews.map((r) => (
            <tr key={r.reviewId}>
              <td>{r.reviewId}</td>
              <td>{r.clientName ?? r.clientId}</td>
              <td><StarRating value={r.rating} readOnly size="sm" /></td>
              <td style={{ maxWidth: 300, whiteSpace: 'pre-wrap' }}>{r.comment}</td>
              <td>{r.imageUrl ? <img src={r.imageUrl} alt="img" style={{ maxWidth: 80, maxHeight: 60 }} /> : '-'}</td>
              <td style={{ maxWidth: 300, whiteSpace: 'pre-wrap' }}>{r.response ?? '-'}</td>
              <td>{new Date(r.reviewDate).toLocaleString()}</td>
              <td>
                <div className="d-flex flex-column gap-1">
                  <button className="btn btn-sm btn-outline-primary" onClick={() => handleReply(r.reviewId)}>Responder</button>
                  <button className="btn btn-sm btn-outline-warning" onClick={() => handleEditClient(r.reviewId, r.rating, r.comment ?? '')}>Editar (Cliente)</button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => handleDeleteReview(r.reviewId)}>Eliminar</button>
                  {r.response && <button className="btn btn-sm btn-outline-secondary mt-1" onClick={() => handleDeleteResponse(r.reviewId)}>Eliminar respuesta</button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

      {editModal && (
        <div
          className="modal d-block"
          style={{ background: 'rgba(0,0,0,0.5)' }}
          tabIndex={-1}
          onClick={(e) => { if ((e.target as HTMLElement).classList.contains('modal')) setEditModal(null); }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Editar rese&ntilde;a</h5>
                <button type="button" className="btn-close" onClick={() => setEditModal(null)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label fw-semibold">Calificación <span className="text-danger">*</span></label>
                  <div>
                    <StarRating
                      value={editModal.rating}
                      onChange={(v) => setEditModal((m) => m ? { ...m, rating: v } : m)}
                      ariaLabel="Calificación"
                    />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Comentario</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    maxLength={500}
                    value={editModal.comment}
                    onChange={(e) => setEditModal((m) => m ? { ...m, comment: e.target.value } : m)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setEditModal(null)}>Cancelar</button>
                <button className="btn btn-primary" onClick={handleEditSave}>Guardar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
