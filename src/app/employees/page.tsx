'use client';

import { useEffect, useState } from 'react';
import { EmployeeService } from '@/services/employee.service';
import { Employee } from '@/models/Employee';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import 'bootstrap/dist/css/bootstrap.min.css';
import { AlertService } from '@/components/common/AlertService';
import { Hanalei } from 'next/font/google';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadEmployees();
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      const data = await EmployeeService.getAllEmployees();
      setEmployees(data);
    } catch (err) {
      setError('Error al cargar los empleados');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (employee: Employee) => {
      const confirmed = await AlertService.confirm(
        '¿Eliminar empleado?',
        `¿Estás seguro de eliminar "${employee.name}"? Esta acción no se puede deshacer.`,
        'Sí, eliminar',
        'Cancelar'
      );
  
      if (confirmed) {
        try {
          await EmployeeService.deactivateEmployee(employee.employeeId!);
          await AlertService.success('¡Eliminado!', 'El empleado ha sido eliminado correctamente');
          loadEmployees();
        } catch (err) {
          await AlertService.error('Error', 'No se pudo eliminar el empleado');
          console.error(err);
        }
      }
    };

  const handleViewEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedEmployee(null);
  };

  const filteredEmployees = employees
    .filter((employee) => employee.isActive)
    .filter((employee) =>
      employee.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="container mt-5 text-center">
          <div className="spinner-border" role="status" />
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
          <h1>Empleados</h1>
          <div className="d-flex gap-2">
            <a href="/employees/deactivated" className="btn btn-secondary">
              <i className="bi bi-archive me-2"></i>
              Desactivados
            </a>
            <a href="/employees/create" className="btn btn-primary">
              <i className="bi bi-plus-circle me-2"></i>
              Registrar Empleado
            </a>
          </div>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="card shadow mb-4">
          <div className="card-body">
            <label className="form-label">
              <i className="bi bi-search me-2"></i>
              Buscar empleado
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="Buscar por nombre..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <small className="text-muted mt-2 d-block">
                Mostrando {filteredEmployees.length} de {employees.length}
              </small>
            )}
          </div>
        </div>

        <div className="card shadow">
          <div className="card-body table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>Empleado</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Especialidad</th>
                  <th>Estado</th>
                  <th className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-5 text-muted">
                      No se encontraron empleados
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((employee, index) => (
                    <tr key={employee.employeeId}>
                      <td className="fw-bold text-muted">{index + 1}</td>
                      <td>
                        <div className="d-flex align-items-center gap-3">
                          {employee.imageUrl ? (
                            <img
                              src={employee.imageUrl}
                              className="rounded-circle"
                              style={{ width: 45, height: 45, objectFit: 'cover' }}
                            />

                          ) : (
                            <div
                              className="bg-light rounded-circle d-flex align-items-center justify-content-center"
                              style={{ width: 45, height: 45 }}
                            >
                              <i className="bi bi-person text-muted"></i>
                            </div>
                          )}

                          <strong>{employee.name}</strong>
                        </div>
                      </td>
                      <td>{employee.email}</td>
                      <td>{employee.phone || '-'}</td>
                      <td>
                        <span className="badge bg-secondary">
                          {employee.specialty || 'Sin especialidad'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${employee.isActive ? 'bg-success' : 'bg-danger'}`}>
                          {employee.isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex justify-content-center gap-2">
                          <button
                            className="btn btn-sm btn-outline-info"
                            onClick={() => handleViewEmployee(employee)}
                          >
                            <i className="bi bi-eye"></i>
                          </button>
                          <a
                            href={`/employees/update/${employee.employeeId}`}
                            className="btn btn-sm btn-outline-warning"
                          >
                            <i className="bi bi-pencil"></i>
                          </a>
                          {employee.isActive && (
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(employee)}
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {showModal && selectedEmployee && (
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
                <h5 className="modal-title">Detalles del Empleado</h5>
                <button className="btn-close btn-close-white" onClick={closeModal} />
              </div>
              <div className="modal-body">
                <h4>{selectedEmployee.name}</h4>
                <p><strong>Email:</strong> {selectedEmployee.email}</p>
                <p><strong>Teléfono:</strong> {selectedEmployee.phone || '-'}</p>
                <p><strong>Especialidad:</strong> {selectedEmployee.specialty || '-'}</p>
                
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={closeModal}>Cerrar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </ProtectedRoute>
  );
}
