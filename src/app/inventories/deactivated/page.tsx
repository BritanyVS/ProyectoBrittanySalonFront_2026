'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { AlertService } from '@/components/common/AlertService';
import { InventoryService } from '@/services/inventory.service';
import { ProductService } from '@/services/product.service';
import type { Inventory } from '@/models/Inventory';
import type { Product } from '@/models/Product';
import 'bootstrap/dist/css/bootstrap.min.css';

type InventoryRow = Inventory & { productName?: string };

export default function InactiveInventoriesPage() {
  const router = useRouter();

  const [inventories, setInventories] = useState<InventoryRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedInventory, setSelectedInventory] = useState<InventoryRow | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('');

  useEffect(() => {
    loadData();
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      const [invData, prodData] = await Promise.all([
        InventoryService.getAll(), // 👈 necesitamos todos para filtrar inactivos
        ProductService.getAllProducts(true),
      ]);

      setProducts(prodData);

      const productMap = new Map<number, string>();
      prodData.forEach((p) => productMap.set(p.productId!, p.productName));

      const rows: InventoryRow[] = (invData ?? []).map((i) => ({
        ...i,
        productName: productMap.get(i.productId) ?? `Producto #${i.productId}`,
      }));

      setInventories(rows);
    } catch (err) {
      setError('Error al cargar inventarios inactivos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedInventory(null);
  };

  const handleViewDetails = (inv: InventoryRow) => {
    setSelectedInventory(inv);
    setShowModal(true);
  };

  const handleReactivate = async (inv: InventoryRow) => {
    const confirmed = await AlertService.confirm(
      '¿Reactivar inventario?',
      `Se reactivará el inventario de "${inv.productName ?? `Producto #${inv.productId}`}".`,
      'Sí, reactivar',
      'Cancelar'
    );

    if (!confirmed) return;

    try {
      await InventoryService.reactivate(inv.inventoryId);
      AlertService.success('Inventario reactivado exitosamente.');
      await loadData();
    } catch (error: any) {
      AlertService.error(error?.message || 'No se pudo reactivar el inventario');
      console.error(error);
    }
  };

  const formatDateTime = (dateString?: string) => {
    if (!dateString) return 'N/A';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleString('es-CR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const filteredInventories = useMemo(() => {
    const s = searchTerm.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();

    // ✅ solo inactivos
    return inventories
      .filter((inv) => !inv.isActive)
      .filter((inv) => {
        const productName = (inv.productName ?? '').toLowerCase();
        const matchesSearch = !s || productName.includes(s) || String(inv.productId).includes(s);
        const matchesLocation = !loc || (inv.location ?? '').toLowerCase().includes(loc);
        return matchesSearch && matchesLocation;
      });
  }, [inventories, searchTerm, locationFilter]);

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
          <div>
            <h1 className="mb-0">Inventarios Desactivados</h1>
          </div>

          <div className="d-flex gap-2">
            <a href="/inventories" className="btn btn-primary">
            <i className="bi bi-arrow-left me-2"></i>
            Volver a Activos
          </a>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {/* Filtros */}
        <div className="card shadow mb-4">
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-6">
                <label htmlFor="searchTerm" className="form-label">
                  <i className="bi bi-search me-2"></i>
                  Buscar por producto
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="searchTerm"
                  placeholder="Ej: Shampoo"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="locationFilter" className="form-label">
                  <i className="bi bi-geo-alt me-2"></i>
                  Filtrar por ubicación
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="locationFilter"
                  placeholder="Ej: Bodega A"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                />
              </div>
            </div>

            {(searchTerm || locationFilter) && (
              <div className="mt-3">
                <small className="text-muted">
                  <i className="bi bi-info-circle me-1"></i>
                  Mostrando {filteredInventories.length} registros
                </small>
                <button
                  className="btn btn-sm btn-link text-decoration-none ms-3"
                  onClick={() => {
                    setSearchTerm('');
                    setLocationFilter('');
                  }}
                >
                  <i className="bi bi-x-circle me-1"></i>
                  Limpiar filtros
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tabla */}
        <div className="card shadow">
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-hover align-middle text-center">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: '50px' }}>#</th>
                    <th className="text-start">Producto</th>
                    <th style={{ width: '110px' }}>Cantidad</th>
                    <th style={{ width: '140px' }}>Ubicación</th>
                    <th style={{ width: '160px' }}>Últ. actualización</th>
                    <th style={{ width: '120px' }}>Estado</th>
                    <th style={{ width: '140px' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInventories.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-5">
                        <div className="text-muted">
                          <i className="bi bi-inbox" style={{ fontSize: '3rem' }}></i>
                          <p className="mt-2">No hay inventarios desactivados</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredInventories.map((inv, index) => (
                      <tr key={inv.inventoryId}>
                        <td className="fw-bold text-muted">{index + 1}</td>

                        <td className="text-start">
                          <div className="fw-semibold">{inv.productName}</div>
                          {inv.notes && (
                            <small className="text-muted">
                              {inv.notes.length > 50 ? `${inv.notes.substring(0, 50)}...` : inv.notes}
                            </small>
                          )}
                        </td>

                        <td className="fw-semibold">{inv.quantity}</td>
                        <td>{inv.location || <span className="text-muted">N/A</span>}</td>

                        <td>
                          <small>{formatDateTime(inv.lastUpdatedAt)}</small>
                        </td>

                        <td>
                          <span className="badge bg-danger">
                            <i className="bi bi-x-circle me-1"></i>
                            Inactivo
                          </span>
                        </td>

                        <td>
                          <div className="d-flex gap-2 justify-content-center">
                            <button
                              className="btn btn-sm btn-outline-info"
                              onClick={() => handleViewDetails(inv)}
                              title="Ver detalles"
                            >
                              <i className="bi bi-eye"></i>
                            </button>

                            <button
                              className="btn btn-sm btn-outline-success"
                              onClick={() => handleReactivate(inv)}
                              title="Reactivar"
                            >
                              <i className="bi bi-arrow-counterclockwise"></i>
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

      {/* Modal detalles */}
      {showModal && selectedInventory && (
        <div
          className="modal fade show"
          style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={closeModal}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header bg-info text-white">
                <h5 className="modal-title">
                  <i className="bi bi-info-circle me-2"></i>
                  Detalles del Inventario
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={closeModal}></button>
              </div>

              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="text-muted small">PRODUCTO</label>
                    <p className="mb-0 fw-semibold">{selectedInventory.productName}</p>
                    <small className="text-muted">ID producto: {selectedInventory.productId}</small>
                  </div>

                  <div className="col-md-6">
                    <label className="text-muted small">ÚLTIMA ACTUALIZACIÓN</label>
                    <p className="mb-0">{formatDateTime(selectedInventory.lastUpdatedAt)}</p>
                  </div>

                  <div className="col-md-4">
                    <label className="text-muted small">CANTIDAD</label>
                    <p className="mb-0 fw-bold fs-5">{selectedInventory.quantity}</p>
                  </div>

                  <div className="col-md-4">
                    <label className="text-muted small">MÍNIMO</label>
                    <p className="mb-0">{selectedInventory.minimumStock}</p>
                  </div>

                  <div className="col-md-4">
                    <label className="text-muted small">MÁXIMO</label>
                    <p className="mb-0">{selectedInventory.maximumStock}</p>
                  </div>

                  <div className="col-md-6">
                    <label className="text-muted small">UBICACIÓN</label>
                    <p className="mb-0">{selectedInventory.location || 'N/A'}</p>
                  </div>

                  <div className="col-md-6">
                    <label className="text-muted small">ESTADO</label>
                    <p className="mb-0">
                      <span className="badge bg-danger">
                        <i className="bi bi-x-circle me-1"></i>
                        Inactivo
                      </span>
                    </p>
                  </div>

                  <div className="col-12">
                    <label className="text-muted small">NOTAS</label>
                    <p className="mb-0">{selectedInventory.notes || 'Sin notas'}</p>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cerrar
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