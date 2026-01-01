import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface StaffRouteProps {
  children: ReactNode;
}

export default function StaffRoute({ children }: StaffRouteProps) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin-dashboard/login" replace />;
  }

  if (!profile?.is_staff) {
    return <Navigate to="/browse-events" replace />;
  }

  return <>{children}</>;
}
