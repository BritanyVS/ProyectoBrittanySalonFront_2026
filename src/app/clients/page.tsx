'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import Link from 'next/link';
import { AlertService } from '@/components/common/AlertService';
import ClientForm from '@/components/forms/ClientForm';

export default function CreateClientPage() {
  const router = useRouter();
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSuccess = (message: string) => {
    setSuccessMessage(message);
    setErrorMessage('');
  
    setTimeout(() => {
      router.push('/dashboard');
    }, 2000);
  };
  const handleError = (error: string) => {
    setErrorMessage(error);
    setSuccessMessage('');
  };
  
  const handleBackClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      
      const hasChanges = (window as any).__formHasChanges?.();
      
      if (hasChanges) {
        const result = await AlertService.confirm(
          '¿Estás seguro?',
          'Si vuelves, los datos ingresados se perderán',
          'Sí, volver',
          'No, continuar creando'
        );
        
        if (result) {
          router.push('/dashboard');
        }
      } else {
        router.push('/dashboard');
      }
    };
  return (
       <>
         <Navbar />
         
         <main className="py-5">
           <div className="container">
             <a href="/dashboard" onClick={handleBackClick} className="btn btn-secondary mb-4">
               <i className="bi bi-arrow-left me-2"></i>
               Volver
             </a>
           </div>
            <ClientForm onSuccess={handleSuccess} onError={handleError} mode={'create'} />
         </main>
         
         <Footer />
       </>
  );
}
