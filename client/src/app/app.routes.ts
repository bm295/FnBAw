import { Routes } from '@angular/router';
import { DashboardPage } from './dashboard/dashboard-page';
import { InventoryPage } from './inventory/inventory-page';
import { MenuPage } from './menu/menu-page';

import { OrderPage } from './orders/order-page';

export const routes: Routes = [
  { path: '', component: DashboardPage },
  { path: 'orders', component: OrderPage },
  { path: 'menu', component: MenuPage },
  { path: 'inventory', component: InventoryPage },
  { path: '**', redirectTo: '' }
];
