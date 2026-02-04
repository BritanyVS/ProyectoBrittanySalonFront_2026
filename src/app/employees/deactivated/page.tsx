"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EmployeeService } from "@/services/employee.service";
import { Employee } from "@/models/Employee";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import "bootstrap/dist/css/bootstrap.min.css";

export default function DeactivatedEmployeesPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadEmployees();
    require("bootstrap/dist/js/bootstrap.bundle.min.js");
  }, []);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      const data = await EmployeeService.getAllEmployees();
      const inactiveEmployees = data.filter((employee) => !employee.isActive);
      setEmployees(inactiveEmployees);
    } catch (err) {
      setError("Error al cargar los empleados desactivados");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (employee: Employee) => {
    setSelectedEmployee(employee);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedEmployee(null);
  };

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
    <>
      <Navbar />

      <main className="container py-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1>Empleados Desactivados</h1>
          <a href="/employees" className="btn btn-secondary">
            <i className="bi bi-arrow-left me-2"></i>
            Volver a Activos
          </a>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="card shadow">
          <div className="card-body table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th style={{ width: "50px" }}>#</th>
                  <th>Empleado</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Especialidad</th>
                  <th style={{ width: "100px" }}>Estado</th>
                  <th style={{ width: "80px" }} className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-5">
                      <div className="text-muted">
                        <i className="bi bi-check-circle" style={{ fontSize: "3rem" }}></i>
                        <p className="mt-2">No hay empleados desactivados</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  employees.map((employee, index) => (
                    <tr key={employee.employeeId}>
                      <td className="fw-bold text-muted">{index + 1}</td>
                      <td>
                        <div className="d-flex align-items-center gap-3">
                          {employee.imageUrl ? (
                            <img
                              src={employee.imageUrl}
                              className="rounded-circle"
                              style={{ width: 45, height: 45, objectFit: "cover" }}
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
                      <td>{employee.phone || "-"}</td>
                      <td>
                        <span className="badge bg-secondary">
                          {employee.specialty || "Sin especialidad"}
                        </span>
                      </td>
                      <td>
                        <span className="badge bg-danger">
                          <i className="bi bi-x-circle me-1"></i>
                          Inactivo
                        </span>
                      </td>
                      <td className="text-center">
                        <button
                          className="btn btn-sm btn-outline-info"
                          onClick={() => handleViewDetails(employee)}
                          title="Ver detalles"
                        >
                          <i className="bi bi-eye"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Modal */}
      {showModal && selectedEmployee && (
        <div
          className="modal fade show"
          style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
          onClick={closeModal}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title">
                  <i className="bi bi-info-circle me-2"></i>
                  Detalles del Empleado (Desactivado)
                </h5>
                <button className="btn-close btn-close-white" onClick={closeModal} />
              </div>
              <div className="modal-body">
                <div className="row">
                  <div className="col-md-4 text-center">
                    {selectedEmployee.imageUrl ? (
                      <img
                        src={selectedEmployee.imageUrl}
                        className="img-fluid rounded-circle mb-3"
                        style={{ width: 180, height: 180, objectFit: "cover" }}
                      />
                    ) : (
                      <div
                        className="bg-light rounded-circle d-flex align-items-center justify-content-center mx-auto"
                        style={{ width: 180, height: 180 }}
                      >
                        <i className="bi bi-person text-muted" style={{ fontSize: "4rem" }}></i>
                      </div>
                    )}
                  </div>

                  <div className="col-md-8">
                    <h4>{selectedEmployee.name}</h4>
                    <p><strong>Email:</strong> {selectedEmployee.email}</p>
                    <p><strong>Teléfono:</strong> {selectedEmployee.phone || "-"}</p>
                    <p><strong>Especialidad:</strong> {selectedEmployee.specialty || "-"}</p>
                    <span className="badge bg-danger fs-6">
                      <i className="bi bi-x-circle me-1"></i>
                      Inactivo
                    </span>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={closeModal}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />

      <style jsx>{`
        .btn-outline-info {
          border-color: #0dcaf0 !important;
          color: #0dcaf0 !important;
          background: white !important;
          transition: all 0.2s ease;
          border-width: 2px !important;
          font-weight: 500;
        }

        .btn-outline-info:hover {
          background: #0dcaf0 !important;
          color: white !important;
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(13, 202, 240, 0.3);
        }

        .table-hover tbody tr:hover {
          background-color: #f8f9fa;
          transform: translateY(-1px);
          transition: all 0.2s ease;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }
      `}</style>
    </>
  );
}