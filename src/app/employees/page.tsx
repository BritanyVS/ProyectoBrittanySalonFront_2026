'use client';

import { useEffect, useState } from 'react';
import { EmployeeService } from '@/services/employee.service';
import { Employee } from '@/models/Employee';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const handleDeactivate = async (employeeId: number) => {
    if (!confirm('¿Estás seguro de eliminar este empleado?')) return;

    try {
      await EmployeeService.deleteEmployee(employeeId);
      loadEmployees();
    } catch (err) {
      alert('Error al eliminar el empleado');
      console.error(err);
    }
  };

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
          <h1>Empleados</h1>
          <a href="/employees/create" className="btn btn-primary">
            Registrar Empleado
          </a>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <div className="table-responsive">
          <table className="table table-striped table-hover align-middle">
            <thead>
              <tr>
                <th>ID</th>
                <th>Foto</th>
                <th>Nombre</th>
                <th>Email</th>
                <th>Teléfono</th>
                <th>Especialidad</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center">
                    No hay empleados registrados
                  </td>
                </tr>
              ) : (
                employees.map((employee) => (
                  <tr key={employee.employeeId}>
                    <td>{employee.employeeId}</td>

                    <td>
                      {employee.imageUrl ? (
                        <img
                          src={employee.imageUrl}
                          alt={employee.name}
                          width={50}
                          height={50}
                          className="rounded-circle object-fit-cover"
                        />
                      ) : (
                        <span className="text-muted">Sin foto</span>
                      )}
                    </td>

                    <td>{employee.name}</td>
                    <td>{employee.email}</td>
                    <td>{employee.phone || '-'}</td>
                    <td>{employee.specialty || '-'}</td>

                    <td>
                      <span
                        className={`badge ${
                          employee.isActive ? 'bg-success' : 'bg-danger'
                        }`}
                      >
                        {employee.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>

                    <td>
                      <div className="btn-group" role="group">
                        <a
                          href={`/employees/${employee.employeeId}`}
                          className="btn btn-sm btn-info"
                        >
                          Ver
                        </a>

                        <a
                          href={`/employees/update/${employee.employeeId}`}
                          className="btn btn-sm btn-warning"
                        >
                          Editar
                        </a>

                        {employee.isActive && (
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() =>
                              handleDeactivate(employee.employeeId!)
                            }
                          >
                            Eliminar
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
      </main>

      <Footer />
    </>
  );
}
