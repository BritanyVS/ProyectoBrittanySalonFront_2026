'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import EmployeeForm from '@/components/forms/EmployeeForm';
import { EmployeeService } from '@/services/employee.service';
import { Employee } from '@/models/Employee';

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

  if (loading) return <div className="container py-5">Cargando...</div>;
  if (!employee) return <div className="container py-5">Empleado no encontrado</div>;

  return (
    <main className="py-5">
      <EmployeeForm 
        mode="edit" 
        initialData={employee} 
        onSuccess={handleSuccess} 
      />
    </main>
  );
}