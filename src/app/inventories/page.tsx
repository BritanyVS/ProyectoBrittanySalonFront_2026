'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import { AlertService } from '@/components/common/AlertService';
import { InventoryService } from '@/services/inventory.service';
import { ProductService } from '@/services/product.service';
import type { Inventory } from '@/models/Inventory';
import type { Product } from '@/models/Product';
import 'bootstrap/dist/css/bootstrap.min.css';

type InventoryRow = Inventory & { productName?: string };

export default function InventoriesPage() {
  const router = useRouter();

  const [inventories, setInventories] = useState<InventoryRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedInventory, setSelectedInventory] = useState<InventoryRow | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [outOfStockOnly, setOutOfStockOnly] = useState(false);

  useEffect(() => {
    loadData();
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      const [invData, prodData] = await Promise.all([
        InventoryService.getAllActive(), // o getAll() si quieres ver todos
        // Ajusta según tu ProductService real:
        ProductService.getAllProducts(true),
      ]);

      setProducts(prodData);

      const productMap = new Map<number, string>();
      prodData.forEach((p) =>productMap.set(p.productId!, p.productName));

      const rows: InventoryRow[] = (invData ?? []).map((i) => ({
        ...i,
        productName: productMap.get(i.productId) ?? `Producto #${i.productId}`,
      }));

      setInventories(rows);
    } catch (err) {
      setError('Error al cargar el inventario');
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

  const handleCreate = () => {
    router.push('/inventories/create');
  };

  const handleEdit = (inventoryId: number) => {
  router.push(`/inventories/update/${inventoryId}`);
};

const handleDeactivate = async (inv: InventoryRow) => {
  const confirmed = await AlertService.confirm(
    '¿Desactivar inventario?',
    `Se desactivará el inventario de "${inv.productName ?? `Producto #${inv.productId}`}".`,
    'Sí, desactivar',
    'Cancelar'
  );

  if (!confirmed) return;

  try {
    await InventoryService.delete(inv.inventoryId); // tu DELETE desactiva
    AlertService.success('Inventario desactivado exitosamente.');
    await loadData(); // recargar tabla
  } catch (error: any) {
    AlertService.error(error?.message || 'No se pudo desactivar el inventario');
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

    return inventories.filter((inv) => {
      const productName = (inv.productName ?? '').toLowerCase();
      const matchesSearch =
        !s ||
        productName.includes(s) ||
        String(inv.productId).includes(s);

      const matchesLocation =
        !loc || (inv.location ?? '').toLowerCase().includes(loc);

      const isOutOfStock = inv.quantity === 0;
      const isLowStock = !isOutOfStock && inv.quantity <= inv.minimumStock;

        const matchesLowStock = !lowStockOnly || isLowStock;
        const matchesOutOfStock = !outOfStockOnly || isOutOfStock;

        return matchesSearch && matchesLocation && matchesLowStock && matchesOutOfStock;
    });
  }, [inventories, searchTerm, locationFilter, lowStockOnly, outOfStockOnly]);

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
    <ProtectedRoute>
      <Navbar />

      <main className="container py-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1>Inventario</h1>
          <div className="d-flex gap-2">
            <a href="/inventories/deactivated" className="btn btn-secondary">
              <i className="bi bi-archive me-2"></i>
              Desactivados
            </a>
            <button className="btn btn-primary" onClick={handleCreate}>
              <i className="bi bi-plus-circle me-2"></i>
              Nuevo Inventario
            </button>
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

              <div className="col-md-4">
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

              <div className="col-md-2 d-flex align-items-end">
                  <div className="d-flex flex-column gap-2">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="lowStockOnly"
                        checked={lowStockOnly}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setLowStockOnly(checked);
                          if (checked) setOutOfStockOnly(false); // exclusión
                        }}
                      />
                      <label className="form-check-label" htmlFor="lowStockOnly">
                        Bajo stock
                      </label>
                    </div>

                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="outOfStockOnly"
                        checked={outOfStockOnly}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setOutOfStockOnly(checked);
                          if (checked) setLowStockOnly(false); // exclusión
                        }}
                      />
                      <label className="form-check-label" htmlFor="outOfStockOnly">
                        Solo agotados
                      </label>
                    </div>
                  </div>
                </div>
            </div>

            {(searchTerm || locationFilter || lowStockOnly) && (
              <div className="mt-3">
                <small className="text-muted">
                  <i className="bi bi-info-circle me-1"></i>
                  Mostrando {filteredInventories.length} de {inventories.length} registros
                </small>
                <button
                  className="btn btn-sm btn-link text-decoration-none ms-3"
                  onClick={() => {
                    setSearchTerm('');
                    setLocationFilter('');
                    setLowStockOnly(false);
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
                    <th style={{ width: '120px' }}>Mínimo</th>
                    <th style={{ width: '120px' }}>Máximo</th>
                    <th style={{ width: '140px' }}>Ubicación</th>
                    <th style={{ width: '160px' }}>Últ. actualización</th>
                    <th style={{ width: '120px' }}>Estado</th>
                    <th style={{ width: '140px' }} className="text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInventories.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-5">
                        <div className="text-muted">
                          <i className="bi bi-inbox" style={{ fontSize: '3rem' }}></i>
                          <p className="mt-2">
                            {inventories.length === 0
                              ? 'No hay inventario activo registrado'
                              : 'No se encontraron registros con los filtros aplicados'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredInventories.map((inv, index) => {
                      const isOut = inv.quantity === 0;
                      const isLow = !isOut && inv.quantity <= inv.minimumStock;

                      return (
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

                          <td className={`fw-semibold ${isOut ? 'text-danger' : isLow ? 'text-warning' : ''}`}>
                            {inv.quantity}
                          </td>
                          

                          <td>{inv.minimumStock}</td>
                          <td>{inv.maximumStock}</td>

                          <td>{inv.location || <span className="text-muted">N/A</span>}</td>

                          <td>
                            <small>{formatDateTime(inv.lastUpdatedAt)}</small>
                          </td>

                          <td>
                            <span className={`badge ${inv.isActive ? 'bg-success' : 'bg-danger'}`}>
                              <i className={`bi ${inv.isActive ? 'bi-check-circle' : 'bi-x-circle'} me-1`}></i>
                              {inv.isActive ? 'Activo' : 'Inactivo'}
                            </span>
                            {isOut ? (
                              <div>
                                <span className="badge bg-danger mt-1">
                                  <i className="bi bi-x-octagon me-1"></i>
                                  Agotado
                                </span>
                              </div>
                            ) : isLow ? (
                              <div>
                                <span className="badge bg-warning text-dark mt-1">
                                  <i className="bi bi-exclamation-triangle me-1"></i>
                                  Bajo stock
                                </span>
                              </div>
                            ) : null}
                          </td>
                          <td>
                            <div className="d-flex gap-2 justify-content-center">
                              {/* Ver */}
                              <button
                                className="btn btn-sm btn-outline-info"
                                onClick={() => handleViewDetails(inv)}
                                title="Ver detalles"
                              >
                                <i className="bi bi-eye"></i>
                              </button>

                              {/* Editar */}
                              <button
                                className="btn btn-sm btn-outline-warning"
                                onClick={() => handleEdit(inv.inventoryId)}
                                title="Editar"
                              >
                                <i className="bi bi-pencil"></i>
                              </button>

                              {/* Eliminar (desactivar) */}
                              <button
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => handleDeactivate(inv)}
                                title="Desactivar"
                              >
                                <i className="bi bi-trash"></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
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
          <div
            className="modal-dialog modal-dialog-centered modal-lg"
            onClick={(e) => e.stopPropagation()}
          >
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
                      <span className={`badge ${selectedInventory.isActive ? 'bg-success' : 'bg-danger'}`}>
                        <i className={`bi ${selectedInventory.isActive ? 'bi-check-circle' : 'bi-x-circle'} me-1`}></i>
                        {selectedInventory.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                      {selectedInventory.quantity === 0 ? (
                    <div>
                      <span className="badge bg-danger mt-1">
                        <i className="bi bi-x-octagon me-1"></i>
                        Agotado
                      </span>
                    </div>
                  ) : selectedInventory.quantity <= selectedInventory.minimumStock ? (
                    <div>
                      <span className="badge bg-warning text-dark mt-1">
                        <i className="bi bi-exclamation-triangle me-1"></i>
                        Bajo stock
                      </span>
                    </div>
                  ) : null} 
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
    </ProtectedRoute>
  );
}
