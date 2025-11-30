import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import AdminPage from './pages/AdminPage';
import type { ComponentType } from 'react';

interface RouteConfig {
  name: string;
  path: string;
  component: ComponentType;
  visible?: boolean;
  requireAuth?: boolean;
  requireAdmin?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: 'Login',
    path: '/',
    component: LoginPage,
    visible: false,
  },
  {
    name: 'Home',
    path: '/home',
    component: HomePage,
    visible: true,
    requireAuth: true,
  },
  {
    name: 'Sign Up',
    path: '/signup',
    component: SignupPage,
    visible: false,
  },
  {
    name: 'Dashboard',
    path: '/dashboard',
    component: DashboardPage,
    visible: false,
    requireAuth: true,
  },
  {
    name: 'Admin',
    path: '/admin',
    component: AdminPage,
    visible: false,
    requireAuth: true,
    requireAdmin: true,
  },
];

export default routes;
