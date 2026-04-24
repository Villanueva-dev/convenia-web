import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login/login').then(m => m.Login) },
  { path: 'register', loadComponent: () => import('./features/auth/register/register').then(m => m.Register) },
  {
    path: '',
    loadComponent: () => import('./layout/shell/shell').then(m => m.Shell),
    canActivate: [authGuard],
    children: [
      { path: 'agreements', loadComponent: () => import('./features/agreements/agreement-list/agreement-list').then(m => m.AgreementList) },
      { path: 'agreements/new', loadComponent: () => import('./features/agreements/agreement-create/agreement-create').then(m => m.AgreementCreate) },
      { path: 'agreements/:id', loadComponent: () => import('./features/agreements/agreement-detail/agreement-detail').then(m => m.AgreementDetail) },
      { path: 'agreements/:id/visits', loadComponent: () => import('./features/visits/visit-list/visit-list').then(m => m.VisitList) },
      { path: 'companies', loadComponent: () => import('./features/companies/company-list/company-list').then(m => m.CompanyList) },
      { path: 'users', loadComponent: () => import('./features/users/user-list/user-list').then(m => m.UserList) },
      { path: '', redirectTo: 'agreements', pathMatch: 'full' },
    ]
  },
  { path: '**', redirectTo: 'agreements' }
];
