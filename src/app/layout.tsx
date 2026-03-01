import "../styles/globals.css";
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import { AuthProvider } from '@/context/AuthContext';
import LocalStorageCleaner from '@/components/common/LocalStorageCleaner';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        <LocalStorageCleaner />
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
