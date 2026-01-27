'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import EmployeeForm from '@/components/forms/EmployeeForm';
import { EmployeeService } from '@/services/employee.service';
import { Employee } from '@/models/Employee';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { AlertService } from '@/components/common/AlertService';

export default function EditEmployeePage() {
  const router = useRouter();
  const params = useParams();
  const employeeId = params.id as string;

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadEmployee = async () => {
      try {
        const data = await EmployeeService.getEmployeeById(Number(employeeId));
        setEmployee(data);
      } catch (error) {
        console.error('Error cargando empleado:', error);
      } finally {
        setLoading(false);
      }
    };

    loadEmployee();
  }, [employeeId]);

  const handleSuccess = () => {
    setTimeout(() => {
      router.push('/employees');
    }, 2000);
  };

  const handleBackClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();

    const hasChanges = (window as any).__formHasChanges?.();

    if (hasChanges) {
      const result = await AlertService.confirm(
        '¿Estás seguro?',
        'Si vuelves, los datos ingresados se perderán',
        'Sí, volver',
        'No, continuar editando'
      );

      if (result) {
        router.push('/employees');
      }
    } else {
      router.push('/employees');
    }
  };

  if (loading) return <div className="container py-5">Cargando...</div>;
  if (!employee) return <div className="container py-5">Empleado no encontrado</div>;

  return (
    <>
      <Navbar />

      <main className="py-5">
        <div className="container">
          <a href="#" onClick={handleBackClick} className="btn btn-secondary mb-4">
            <i className="bi bi-arrow-left me-2"></i>
            Volver
          </a>
        </div>

        <EmployeeForm
          mode="edit"
          initialData={employee}
          onSuccess={handleSuccess}
        />
      </main>

      <Footer />
    </>
  );
}
