import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Guards routes based on authentication and optional role requirement.
 * - Redirects unauthenticated users (no token) to /.
 * - Redirects non-doctors away from /doctor to /my-appointments.
 * - Redirects non-admins away from /admin.
 */
function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    if (requiredRole === 'admin' && role === 'doctor') {
      return <Navigate to="/doctor" replace />;
    }
    return <Navigate to="/my-appointments" replace />;
  }

  return children;
}

export default ProtectedRoute;
