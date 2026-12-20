import { Routes } from '@angular/router';
import { matchAuthenticated, matchUnauthenticated } from './auth/auth-match';

export const routes: Routes = [
  {
    path: '',
    canMatch: [matchAuthenticated],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./home/home.component').then((m) => m.Home),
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
    loadComponent: () => import('./login/login.component').then((m) => m.Login),
  },
  {
    path: '**',
    loadComponent: () => import('./auth/auth-error/auth-error.component').then((m) => m.AuthError),
  },
];
