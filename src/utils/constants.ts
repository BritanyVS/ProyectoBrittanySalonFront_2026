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
} as const;



