'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ProductService } from '@/services/product.service';
import { Product } from '@/models/Product';
import { AlertService } from '@/components/common/AlertService';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function ProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [expirationFilter, setExpirationFilter] = useState('');

  useEffect(() => {
    loadProducts();
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await ProductService.getAllProducts(true);
      setProducts(data);
    } catch (err) {
      setError('Error al cargar los productos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (product: Product) => {
    setSelectedProduct(product);
    setShowModal(true);
  };

  const handleEdit = (productId: number) => {
    router.push(`/products/update/${productId}`);
  };

  const handleDelete = async (product: Product) => {
    const confirmed = await AlertService.confirm(
      '¿Desactivar producto?',
      `¿Estás seguro de desactivar "${product.productName}"? Podrás reactivarlo desde la sección de productos desactivados.`,
      'Sí, desactivar',
      'Cancelar'
    );

    if (confirmed) {
      try {
        await ProductService.deactivateProduct(product.productId!);
        await AlertService.success('¡Desactivado!', 'El producto ha sido desactivado correctamente');
        loadProducts();
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'No se pudo desactivar el producto';
        
        // Mostrar título más específico si el error es por citas pendientes
        const title = errorMessage.toLowerCase().includes('citas pendientes') || 
                      errorMessage.toLowerCase().includes('asociado a citas') ?
                      'Producto asociado a citas pendientes' : 
                      'Error al desactivar';
        
        await AlertService.error(title, errorMessage);
        console.error(err);
      }
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedProduct(null);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-CR', {
      style: 'currency',
      currency: 'CRC',
      minimumFractionDigits: 0
    }).format(price);
  };

  const filteredProducts = products.filter((product) => {
    const searchLower = searchTerm.toLowerCase();
    const matchesName = product.productName.toLowerCase().includes(searchLower);
    const matchesDescription = product.productDescription?.toLowerCase().includes(searchLower) ?? false;
    const matchesCategory = product.categoryName?.toLowerCase().includes(searchLower) ?? false;
    const matchesSearch = matchesName || matchesDescription || matchesCategory;

    let matchesExpiration = true;
    if (expirationFilter) {
      if (product.expirationDate) {
        const productDate = new Date(product.expirationDate);
        const productYear = productDate.getFullYear();
        const productMonth = String(productDate.getMonth() + 1).padStart(2, '0');
        const productDay = String(productDate.getDate()).padStart(2, '0');
        const productDateStr = `${productYear}-${productMonth}-${productDay}`;
        
        matchesExpiration = productDateStr === expirationFilter;
      } else {
        matchesExpiration = false;
      }
    }

    return matchesSearch && matchesExpiration;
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
    <ProtectedRoute>
      <Navbar />
      <main className="container py-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1>Productos</h1>
          <div className="d-flex gap-2">
            <a href="/categories" className="btn btn-info text-white">
              <i className="bi bi-tags me-2"></i>
              Categorías
            </a>
            <a href="/products/deactivated" className="btn btn-secondary">
              <i className="bi bi-archive me-2"></i>
              Desactivados
            </a>
            <a href="/products/create" className="btn btn-primary">
              <i className="bi bi-plus-circle me-2"></i>
              Nuevo Producto
            </a>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <div className="card shadow mb-4">
          <div className="card-body">
            <div className="row">
              <div className="col-md-8">
                <label htmlFor="searchTerm" className="form-label">
                  <i className="bi bi-search me-2"></i>
                  Buscar producto
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="searchTerm"
                  placeholder="Buscar por nombre, descripción o categoría..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="expirationFilter" className="form-label">
                  <i className="bi bi-calendar me-2"></i>
                  Filtrar por vencimiento
                </label>
                <input
                  type="date"
                  className="form-control"
                  id="expirationFilter"
                  value={expirationFilter}
                  onChange={(e) => setExpirationFilter(e.target.value)}
                />
              </div>
            </div>
            {(searchTerm || expirationFilter) && (
              <div className="mt-3">
                <small className="text-muted">
                  <i className="bi bi-info-circle me-1"></i>
                  Mostrando {filteredProducts.length} de {products.length} productos
                </small>
                <button
                  className="btn btn-sm btn-link text-decoration-none ms-3"
                  onClick={() => {
                    setSearchTerm('');
                    setExpirationFilter('');
                  }}
                >
                  <i className="bi bi-x-circle me-1"></i>
                  Limpiar filtros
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
                    <th style={{ width: '120px' }}>Categoría</th>
                    <th style={{ width: '120px' }}>Precio</th>
                    <th style={{ width: '120px' }}>Vencimiento</th>
                    <th style={{ width: '100px' }}>Estado</th>
                    <th style={{ width: '100px' }}>Imagen</th>
                    <th style={{ width: '180px' }} className="text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-5">
                        <div className="text-muted">
                          <i className="bi bi-inbox" style={{ fontSize: '3rem' }}></i>
                          <p className="mt-2">
                            {products.length === 0 
                              ? 'No hay productos activos registrados'
                              : 'No se encontraron productos con los filtros aplicados'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((product, index) => (
                      <tr key={product.productId}>
                        <td className="fw-bold text-muted">{index + 1}</td>
                        <td>
                          <div className="fw-semibold">{product.productName}</div>
                          {product.productDescription && (
                            <small className="text-muted">
                              {product.productDescription.length > 50 
                                ? `${product.productDescription.substring(0, 50)}...` 
                                : product.productDescription}
                            </small>
                          )}
                        </td>
                        <td>
                          <span className="badge bg-info">
                            {product.categoryName || 'Sin categoría'}
                          </span>
                        </td>
                        <td className="fw-semibold text-success">
                          {formatPrice(product.price)}
                        </td>
                        <td>
                          <small>{formatDate(product.expirationDate)}</small>
                        </td>
                        <td>
                          <span className={`badge ${product.isActive ? 'bg-success' : 'bg-danger'}`}>
                            <i className={`bi ${product.isActive ? 'bi-check-circle' : 'bi-x-circle'} me-1`}></i>
                            {product.isActive ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td>
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.productName}
                              className="img-thumbnail"
                              style={{ width: '60px', height: '60px', objectFit: 'cover' }}
                            />
                          ) : (
                            <div
                              className="bg-light d-flex align-items-center justify-content-center"
                              style={{ width: '60px', height: '60px', borderRadius: '4px' }}
                            >
                              <i className="bi bi-image text-muted"></i>
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="d-flex gap-2 justify-content-center">
                            <button
                              className="btn btn-sm btn-outline-info"
                              onClick={() => handleViewDetails(product)}
                              title="Ver detalles"
                            >
                              <i className="bi bi-eye"></i>
                            </button>
                            <button
                              className="btn btn-sm btn-outline-warning"
                              onClick={() => handleEdit(product.productId!)}
                              title="Editar"
                            >
                              <i className="bi bi-pencil"></i>
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(product)}
                              title="Eliminar"
                            >
                              <i className="bi bi-trash"></i>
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

      {showModal && selectedProduct && (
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
                  Detalles del Producto
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={closeModal}
                ></button>
              </div>
              <div className="modal-body">
                <div className="row">
                  <div className="col-md-5">
                    {selectedProduct.imageUrl ? (
                      <img
                        src={selectedProduct.imageUrl}
                        alt={selectedProduct.productName}
                        className="img-fluid rounded shadow-sm"
                        style={{ width: '100%', height: 'auto', maxHeight: '300px', objectFit: 'cover' }}
                      />
                    ) : (
                      <div
                        className="bg-light d-flex align-items-center justify-content-center rounded"
                        style={{ height: '300px' }}
                      >
                        <i className="bi bi-image text-muted" style={{ fontSize: '4rem' }}></i>
                      </div>
                    )}
                  </div>
                  <div className="col-md-7">
                    <h4 className="mb-3">{selectedProduct.productName}</h4>
                    
                    <div className="mb-3">
                      <label className="text-muted small">DESCRIPCIÓN</label>
                      <p className="mb-0">{selectedProduct.productDescription || 'Sin descripción'}</p>
                    </div>
                    
                    <div className="mb-3">
                      <label className="text-muted small">CATEGORÍA</label>
                      <p className="mb-0">
                        <span className="badge bg-info">
                          {selectedProduct.categoryName || 'Sin categoría'}
                        </span>
                      </p>
                    </div>
                    
                    <div className="row mb-3">
                      <div className="col-6">
                        <label className="text-muted small">PRECIO</label>
                        <p className="mb-0 fw-bold text-success fs-4">
                          {formatPrice(selectedProduct.price)}
                        </p>
                      </div>
                      <div className="col-6">
                        <label className="text-muted small">FECHA DE VENCIMIENTO</label>
                        <p className="mb-0">{formatDate(selectedProduct.expirationDate)}</p>
                      </div>
                    </div>
                    
                    <div className="mb-3">
                      <label className="text-muted small">ESTADO</label>
                      <p className="mb-0">
                        <span className={`badge ${selectedProduct.isActive ? 'bg-success' : 'bg-danger'}`}>
                          <i className={`bi ${selectedProduct.isActive ? 'bi-check-circle' : 'bi-x-circle'} me-1`}></i>
                          {selectedProduct.isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      </p>
                    </div>
                  </div>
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
                  className="btn btn-warning"
                  onClick={() => {
                    closeModal();
                    handleEdit(selectedProduct.productId!);
                  }}
                >
                  <i className="bi bi-pencil me-2"></i>
                  Editar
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
