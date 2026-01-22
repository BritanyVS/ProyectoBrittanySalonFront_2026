export const ROUTES = {
  // Rutas principales
  HOME: '/',
  DASHBOARD: '/dashboard',
  LOGIN: '/login',

  // Rutas de empleados
  EMPLOYEES: '/employees',
  EMPLOYEES_CREATE: '/employees/create',
  EMPLOYEES_VIEW: (id: number) => `/employees/${id}`,
  EMPLOYEES_EDIT: (id: number) => `/employees/${id}/edit`,

  // Rutas de servicios
  SERVICES: '/services',
  SERVICES_CREATE: '/services/create',
  SERVICES_VIEW: (id: number) => `/services/${id}`,
  SERVICES_EDIT: (id: number) => `/services/${id}/edit`,
} as const;



