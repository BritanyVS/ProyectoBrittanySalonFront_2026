"use client";

import React from "react";
import useReviews from "@/hooks/useReviews";
import StarRating from "@/components/ui/StarRating";
import { AlertService } from "@/components/common/AlertService";

export default function ReviewTable() {
  const { reviews, loading, error, addResponse, deleteResponse, deleteReview, updateClient, fetchAll } = useReviews();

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

  const handleEditClient = async (reviewId: number, currentRating: number, currentComment?: string | null) => {
    try {
      const ratingStr = window.prompt('Nueva calificación (1-5):', String(currentRating));
      if (!ratingStr) return;
      const rating = parseInt(ratingStr);
      if (Number.isNaN(rating) || rating < 1 || rating > 5) {
        await AlertService.error('Calificación inválida', 'La calificación debe ser entre 1 y 5');
        return;
      }
      const comment = window.prompt('Nuevo comentario:', currentComment ?? '') || '';
      await updateClient(reviewId, { rating, comment });
      await AlertService.success('Actualizado', 'Reseña actualizada');
    } catch (err: any) {
      await AlertService.error('Error', err?.message || 'No se pudo actualizar la reseña');
    }
  };

  if (loading) return <div>Cargando reseñas...</div>;
  if (error) return <div className="text-danger">Error cargando reseñas</div>;

  return (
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
              <td colSpan={8}>No hay reseñas registradas.</td>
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
  );
}
