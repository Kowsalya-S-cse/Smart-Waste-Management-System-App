import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import Header from '@/components/common/Header';
import routes from './routes';
import { ReactElement } from 'react';

function ProtectedRoute({ 
  children, 
  requireAuth, 
  requireAdmin 
}: { 
  children: ReactElement; 
  requireAuth?: boolean; 
  requireAdmin?: boolean;
}) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (requireAuth && !user) {
    return <Navigate to="/" replace />;
  }

  if (requireAdmin && profile?.role !== 'admin') {
    return <Navigate to="/home" replace />;
  }

  // If user is logged in and trying to access login page, redirect to home
  if (user && window.location.pathname === '/') {
    return <Navigate to="/home" replace />;
  }

  return children;
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="flex flex-col min-h-screen">
          <Header />
          <Toaster />
          <main className="flex-grow">
            <Routes>
              {routes.map((route, index) => {
                const Component = route.component;
                return (
                  <Route
                    key={index}
                    path={route.path}
                    element={
                      <ProtectedRoute 
                        requireAuth={route.requireAuth} 
                        requireAdmin={route.requireAdmin}
                      >
                        <Component />
                      </ProtectedRoute>
                    }
                  />
                );
              })}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </Router>
  );
}
