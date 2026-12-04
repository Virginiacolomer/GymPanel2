import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { publicGuard } from './core/guards/public.guard';

// Configuracion de rutas centralizadas de toda la aplicacion con lazy loading.
export const routes: Routes = [
  // Rutas publicas
  {
    path: '',
    loadComponent: () =>
      import('./pages/pagina-inicio/pagina-inicio').then((m) => m.PaginaInicio),
    canActivate: [publicGuard],
  },
  {
    path: 'inicio',
    loadComponent: () =>
      import('./pages/pagina-inicio/pagina-inicio').then((m) => m.PaginaInicio),
    canActivate: [publicGuard],
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
    canActivate: [publicGuard],
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register').then((m) => m.Register),
    canActivate: [publicGuard],
  },

  // Rutas exclusivas para ENTRENADOR
  {
    path: 'menu-entrenador',
    loadComponent: () =>
      import('./pages/menu-entrenador/menu-entrenador').then((m) => m.MenuEntrenador),
    canActivate: [authGuard],
    data: { role: 'ENTRENADOR' },
  },
  {
    path: 'alta-entrenador',
    loadComponent: () =>
      import('./features/usuarios/pages/alta-entrenador/alta-entrenador').then(
        (m) => m.AltaEntrenador,
      ),
    canActivate: [authGuard],
    data: { role: 'ENTRENADOR' },
  },
  {
    path: 'gestion-usuarios',
    loadComponent: () =>
      import('./pages/gestion-usuarios/gestion-usuarios').then((m) => m.GestionUsuarios),
    canActivate: [authGuard],
    data: { role: 'ENTRENADOR' },
  },
  {
    path: 'alta-usuarios',
    loadComponent: () =>
      import('./pages/alta-usuarios/alta-usuarios').then((m) => m.AltaUsuarios),
    canActivate: [authGuard],
    data: { role: 'ENTRENADOR' },
  },
  {
    path: 'asignar-plan',
    loadComponent: () =>
      import('./features/planes/pages/asignar-plan/asignar-plan').then((m) => m.AsignarPlan),
    canActivate: [authGuard],
    data: { role: 'ENTRENADOR' },
  },
  {
    path: 'crear-plan',
    loadComponent: () =>
      import('./features/planes/pages/crear-plan/crear-plan').then((m) => m.CrearPlan),
    canActivate: [authGuard],
    data: { role: 'ENTRENADOR' },
  },
  {
    path: 'crear-ejercicios',
    loadComponent: () =>
      import('./pages/crear-ejercicios/crear-ejercicios').then((m) => m.CrearEjercicios),
    canActivate: [authGuard],
    data: { role: 'ENTRENADOR' },
  },
  {
    path: 'editar-plan',
    loadComponent: () =>
      import('./features/planes/pages/editar-plan/editar-plan').then((m) => m.EditarPlan),
    canActivate: [authGuard],
    data: { role: 'ENTRENADOR' },
  },
  {
    path: 'ver-plan',
    loadComponent: () =>
      import('./features/planes/pages/ver-plan/ver-plan').then((m) => m.VerPlan),
    canActivate: [authGuard],
    data: { role: 'ENTRENADOR' },
  },

  // Rutas exclusivas para CLIENTE
  {
    path: 'menu-cliente',
    loadComponent: () =>
      import('./pages/menu-cliente/menu-cliente').then((m) => m.MenuCliente),
    canActivate: [authGuard],
    data: { role: 'CLIENTE' },
  },
  {
    path: 'mi-plan',
    loadComponent: () => import('./features/planes/pages/mi-plan/mi-plan').then((m) => m.MiPlan),
    canActivate: [authGuard],
    data: { role: 'CLIENTE' },
  },
  {
    path: 'registrar-sesion',
    loadComponent: () =>
      import('./features/sesiones/pages/registrar-sesion/registrar-sesion').then(
        (m) => m.RegistrarSesionPage,
      ),
    canActivate: [authGuard],
    data: { role: 'CLIENTE' },
  },
  {
    path: 'evolucion-fisica',
    loadComponent: () =>
      import('./features/progreso/pages/evolucion-fisica/evolucion-fisica').then(
        (m) => m.EvolucionFisicaPage,
      ),
    canActivate: [authGuard],
    data: { role: 'CLIENTE' },
  },
  {
    path: 'calculadora-1rm',
    loadComponent: () =>
      import('./features/sesiones/pages/calculadora-1rm/calculadora-1rm').then(
        (m) => m.Calculadora1RmPage,
      ),
    canActivate: [authGuard],
    data: { role: 'CLIENTE' },
  },

  // Rutas autenticadas para CLIENTE y ADMIN (CU9: historial de sesiones)
  {
    path: 'historial-sesiones',
    loadComponent: () =>
      import('./features/sesiones/pages/historial-sesiones/historial-sesiones').then(
        (m) => m.HistorialSesionesPage,
      ),
    canActivate: [authGuard],
  },

  // Comodin: cualquier URL no existente redirige al home
  { path: '**', redirectTo: '' },
];
