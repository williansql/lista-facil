import {Routes} from '@angular/router';

export const routes: Routes = [
  {
    path: 'auth',
    loadComponent: () => import('./features/auth/auth.component').then(m => m.AuthComponent)
  },
  {
    path: '',
    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'establishment/:id',
    loadComponent: () => import('./features/establishment/establishment.component').then(m => m.EstablishmentComponent)
  },
  {
    path: 'establishment/:estId/list/:listId',
    loadComponent: () => import('./features/shopping-list/shopping-list.component').then(m => m.ShoppingListComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
