import AppointmentForm from '@/components/forms/AppointmentForm';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import ProtectedRoute from '@/components/common/ProtectedRoute';

export default function AppointmentPage() {
  return (
    <ProtectedRoute>
      <Navbar />
      <AppointmentForm />
      <Footer />
    </ProtectedRoute>
  );
} 
