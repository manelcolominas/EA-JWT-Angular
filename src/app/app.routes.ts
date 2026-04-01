import { Routes } from '@angular/router';
import { OrganizationList } from './organization-list/organization-list';
import { UserList } from './user-list/user-list';
import { authGuard, guestGuard } from './guards/auth.guard';

export const routes: Routes = [
  // Public routes — redirect to /organizations if already logged in
  {
    path: 'login',
    loadComponent: () => import('./login/login').then((m) => m.LoginComponent),
    canActivate: [guestGuard],
  },
  {
    path: 'signup',
    loadComponent: () => import('./signup/signup').then((m) => m.SignupComponent),
    canActivate: [guestGuard],
  },

  // Protected routes
  { path: 'organizations', component: OrganizationList, canActivate: [authGuard] },
  { path: 'users', component: UserList, canActivate: [authGuard] },

  // Default
  { path: '', redirectTo: 'organizations', pathMatch: 'full' },
  { path: '**', redirectTo: 'organizations' },
];
