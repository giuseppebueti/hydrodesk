import { Routes } from '@angular/router';
import { roleGuard } from './core/auth/role.guard';
import { loginGuard } from './core/auth/login.guard';
import { LoginComponent } from './features/auth/login.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [loginGuard],
    component: LoginComponent
  },
  {
    path: 'admin/users',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRATOR', 'ACCOUNTANT'] },
    loadComponent: () => import('./features/admin/user-pages').then((m) => m.UserPagesComponent)
  },
  {
    path: 'admin/notifications',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRATOR', 'DISPATCHER'] },
    loadComponent: () => import('./features/admin/notification-log.component').then((m) => m.NotificationLogComponent)
  },
  {
    path: 'account',
    canActivate: [roleGuard],
    loadComponent: () => import('./features/account/account-profile.component').then((m) => m.AccountProfileComponent)
  },
  {
    path: 'customers',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRATOR', 'DISPATCHER', 'ACCOUNTANT'] },
    loadComponent: () => import('./features/customers/customer-pages').then((m) => m.CustomerPagesComponent)
  },
  {
    path: 'installations/:id/history',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRATOR', 'DISPATCHER', 'ACCOUNTANT'] },
    loadComponent: () => import('./features/installations/installation-history.component').then((m) => m.InstallationHistoryComponent)
  },
  {
    path: 'requests',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRATOR', 'DISPATCHER'] },
    loadComponent: () => import('./features/requests/request-pages').then((m) => m.RequestPagesComponent)
  },
  {
    path: 'calendar',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRATOR', 'DISPATCHER'] },
    loadComponent: () => import('./features/calendar/dispatch-calendar.component').then((m) => m.DispatchCalendarComponent)
  },
  {
    path: 'jobs/latest',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRATOR', 'DISPATCHER', 'ACCOUNTANT'] },
    loadComponent: () => import('./features/installations/latest-jobs-page.component').then((m) => m.LatestJobsPageComponent)
  },
  {
    path: 'jobs/:id',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRATOR', 'DISPATCHER'] },
    loadComponent: () => import('./features/jobs/job-detail.component').then((m) => m.JobDetailComponent)
  },
  {
    path: 'technician/my-jobs',
    canActivate: [roleGuard],
    data: { roles: ['TECHNICIAN'] },
    loadComponent: () => import('./features/technician/technician-worklist.component').then((m) => m.TechnicianWorklistComponent)
  },
  {
    path: 'inventory',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRATOR', 'DISPATCHER'] },
    loadComponent: () => import('./features/inventory/inventory-pages').then((m) => m.InventoryPagesComponent)
  },
  {
    path: 'reports',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRATOR', 'DISPATCHER', 'ACCOUNTANT'] },
    loadComponent: () => import('./features/reports/report-charts.component').then((m) => m.ReportChartsComponent)
  },
  {
    path: '',
    pathMatch: 'full',
    canActivate: [roleGuard],
    loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
