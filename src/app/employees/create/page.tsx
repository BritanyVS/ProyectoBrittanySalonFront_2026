'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import EmployeeForm from '@/components/forms/EmployeeForm';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function CreateEmployeePage() {
  const router = useRouter();
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSuccess = (message: string) => {
    setSuccessMessage(message);
    setErrorMessage('');
  
    setTimeout(() => {
      router.push('/employees');
    }, 2000);
  };
  const handleError = (error: string) => {
    setErrorMessage(error);
    setSuccessMessage('');
  };
  return (
    <main className="py-5">
      {successMessage && (
        <div className="container mb-3">
          <div className="alert alert-success alert-dismissible fade show" role="alert">
            <strong>¡Éxito!</strong> {successMessage}
            <button
              type="button"
              className="btn-close"
              onClick={() => setSuccessMessage('')}
            ></button>
          </div>
        </div>
      )}
      {errorMessage && (
        <div className="container mb-3">
          <div className="alert alert-danger alert-dismissible fade show" role="alert">
            <strong>¡Error!</strong> {errorMessage}
            <button
              type="button"
              className="btn-close"
              onClick={() => setErrorMessage('')}
            ></button>
          </div>
        </div>
      )}
      <EmployeeForm onSuccess={handleSuccess} onError={handleError} mode={'create'} />
    </main>
  );
}
