'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ClientForm from '@/components/forms/ClientForm';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function RegisterPage() {
  const router = useRouter();

  const handleSuccess = (message: string) => {
    setTimeout(() => {
      router.push('/login');
    }, 2000);
  };

  const handleError = (error: string) => {
    console.error(error);
  };

  return (
    <div style={{ padding: '40px 20px', minHeight: '100vh', backgroundColor: '#f8f9fa' }}>
      <div className="container">
        <ClientForm 
          onSuccess={handleSuccess} 
          onError={handleError} 
          mode="create"
          registerMode={true}
        />
      </div>
    </div>
  );
}
