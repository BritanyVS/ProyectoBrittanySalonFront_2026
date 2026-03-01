export const ROUTES = {
  HOME: '/',
  DASHBOARD: '/dashboard',
  LOGIN: '/login',

  EMPLOYEES: '/employees',
  EMPLOYEES_CREATE: '/employees/create',
  EMPLOYEES_VIEW: (id: number) => `/employees/${id}`,
  EMPLOYEES_EDIT: (id: number) => `/employees/${id}/edit`,

  SERVICES: '/services',
  SERVICES_CREATE: '/services/create',
  SERVICES_VIEW: (id: number) => `/services/${id}`,
  SERVICES_EDIT: (id: number) => `/services/${id}/edit`,
} as const;



