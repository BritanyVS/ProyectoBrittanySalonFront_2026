'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import ServiceForm from '@/components/forms/ServiceForm';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function CreateServicePage() {
  const router = useRouter();
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  const handleSuccess = (message: string) => {
    setSuccessMessage(message);
    setErrorMessage('');
  
    setTimeout(() => {
      router.push('/services');
    }, 2000);
  };

  const handleError = (error: string) => {
    setErrorMessage(error);
    setSuccessMessage('');
  };

  return (
    <>
      <Navbar />
      
      <main className="py-5">
        <div className="container">
          <Link href="/dashboard" className="btn btn-back mb-4">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="20" 
              height="20" 
              fill="currentColor" 
              viewBox="0 0 16 16"
              style={{ marginRight: '8px' }}
            >
              <path fillRule="evenodd" d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8z"/>
            </svg>
            Volver
          </Link>
        </div>
        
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
        <ServiceForm onSuccess={handleSuccess} onError={handleError} />
      </main>
      
      <Footer />
    </>
  );
}
