import { Routes } from '@angular/router';
import { matchAuthenticated, matchUnauthenticated } from './auth/auth-match';

export const routes: Routes = [
  {
    path: '',
    canMatch: [matchAuthenticated],
    data: { transitionPage: 'authenticated' },
    loadComponent: () =>
      import('./authenticated-shell/authenticated-shell.component').then((m) => m.AuthenticatedShell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./service-calls/dashboard.component').then((m) => m.Dashboard),
      },
      {
        path: '**',
        loadComponent: () => import('./not-found/not-found.component').then((m) => m.NotFound),
      },
    ],
  },
  {
    path: '**',
    canMatch: [matchUnauthenticated],
    data: { transitionPage: 'login' },
    loadComponent: () => import('./login/login.component').then((m) => m.Login),
  },
  {
    path: '**',
    loadComponent: () => import('./auth/auth-error/auth-error.component').then((m) => m.AuthError),
  },
];
