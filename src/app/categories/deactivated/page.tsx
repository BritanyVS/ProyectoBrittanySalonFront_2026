'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CategoryService } from '@/services/category.service';
import { Category } from '@/models/Category';
import { AlertService } from '@/components/common/AlertService';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function DeactivatedCategoriesPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadCategories();
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const data = await CategoryService.getAllCategories(false);
      setCategories(data);
    } catch (err) {
      setError('Error al cargar las categorías desactivadas');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (category: Category) => {
    setSelectedCategory(category);
    setShowModal(true);
  };

  const handleReactivate = async (category: Category) => {
    const confirmed = await AlertService.confirm(
      '¿Reactivar categoría?',
      `¿Estás seguro de reactivar "${category.categoryName}"?`,
      'Sí, reactivar',
      'Cancelar'
    );

    if (confirmed) {
      try {
        await CategoryService.reactivateCategory(category.categoryId!);
        await AlertService.success('¡Reactivada!', 'La categoría ha sido reactivada correctamente');
        loadCategories();
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'No se pudo reactivar la categoría';
        await AlertService.error('Error al reactivar', errorMessage);
        console.error(err);
      }
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedCategory(null);
  };

  const filteredCategories = categories.filter((category) => {
    const searchLower = searchTerm.toLowerCase();
    const matchesName = category.categoryName.toLowerCase().includes(searchLower);
    const matchesDescription = category.categoryDescription?.toLowerCase().includes(searchLower) ?? false;
    return matchesName || matchesDescription;
  });

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="container mt-5 text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="container py-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1>Categorías Desactivadas</h1>
          <a href="/categories" className="btn btn-primary">
            <i className="bi bi-arrow-left me-2"></i>
            Volver a Activas
          </a>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <div className="card shadow mb-4">
          <div className="card-body">
            <div className="row">
              <div className="col-12">
                <label htmlFor="searchTerm" className="form-label">
                  <i className="bi bi-search me-2"></i>
                  Buscar categoría
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="searchTerm"
                  placeholder="Buscar por nombre o descripción..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            {searchTerm && (
              <div className="mt-3">
                <small className="text-muted">
                  <i className="bi bi-info-circle me-1"></i>
                  Mostrando {filteredCategories.length} de {categories.length} categorías
                </small>
                <button
                  className="btn btn-sm btn-link text-decoration-none ms-3"
                  onClick={() => setSearchTerm('')}
                >
                  <i className="bi bi-x-circle me-1"></i>
                  Limpiar búsqueda
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="card shadow">
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: '50px' }}>#</th>
                    <th>Nombre</th>
                    <th>Descripción</th>
                    <th style={{ width: '100px' }}>Estado</th>
                    <th style={{ width: '150px' }} className="text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-5">
                        <div className="text-muted">
                          <i className="bi bi-inbox" style={{ fontSize: '3rem' }}></i>
                          <p className="mt-2">
                            {categories.length === 0 
                              ? 'No hay categorías desactivadas'
                              : 'No se encontraron categorías con los filtros aplicados'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCategories.map((category, index) => (
                      <tr key={category.categoryId}>
                        <td className="fw-bold text-muted">{index + 1}</td>
                        <td className="fw-semibold">{category.categoryName}</td>
                        <td>
                          {category.categoryDescription ? (
                            <small className="text-muted">
                              {category.categoryDescription.length > 80 
                                ? `${category.categoryDescription.substring(0, 80)}...` 
                                : category.categoryDescription}
                            </small>
                          ) : (
                            <small className="text-muted fst-italic">Sin descripción</small>
                          )}
                        </td>
                        <td>
                          <span className="badge bg-danger">
                            <i className="bi bi-x-circle me-1"></i>
                            Inactiva
                          </span>
                        </td>
                        <td>
                          <div className="d-flex gap-2 justify-content-center">
                            <button
                              className="btn btn-sm btn-outline-info"
                              onClick={() => handleViewDetails(category)}
                              title="Ver detalles"
                            >
                              <i className="bi bi-eye"></i>
                            </button>
                            <button
                              className="btn btn-sm btn-outline-success"
                              onClick={() => handleReactivate(category)}
                              title="Reactivar"
                            >
                              <i className="bi bi-arrow-clockwise"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      {showModal && selectedCategory && (
        <div
          className="modal fade show"
          style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={closeModal}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header bg-secondary text-white">
                <h5 className="modal-title">
                  <i className="bi bi-info-circle me-2"></i>
                  Detalles de la Categoría Desactivada
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={closeModal}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="text-muted small">NOMBRE</label>
                  <p className="mb-0 fw-bold">{selectedCategory.categoryName}</p>
                </div>
                
                <div className="mb-3">
                  <label className="text-muted small">DESCRIPCIÓN</label>
                  <p className="mb-0">{selectedCategory.categoryDescription || 'Sin descripción'}</p>
                </div>
                
                <div className="mb-3">
                  <label className="text-muted small">ESTADO</label>
                  <p className="mb-0">
                    <span className="badge bg-danger">
                      <i className="bi bi-x-circle me-1"></i>
                      Inactiva
                    </span>
                  </p>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeModal}
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  className="btn btn-success"
                  onClick={() => {
                    closeModal();
                    handleReactivate(selectedCategory);
                  }}
                >
                  <i className="bi bi-arrow-clockwise me-2"></i>
                  Reactivar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
}
