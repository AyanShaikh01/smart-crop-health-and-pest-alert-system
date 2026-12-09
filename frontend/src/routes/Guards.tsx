import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from '../components/common/ui';

export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="grid min-h-screen place-items-center bg-earth p-5"><div className="w-full max-w-md"><LoadingState label="Checking your field workspace…" /></div></div>;
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="grid min-h-screen place-items-center bg-earth p-5"><div className="w-full max-w-md"><LoadingState label="Checking your session…" /></div></div>;
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
