
import { Navigate } from 'react-router-dom';
import {
  clearStoredSession,
  getValidSessionUser
} from '../lib/session';

function ProtectedRoute({ children, allowedRole }) {
  const user = getValidSessionUser();

  if (!user) {
    clearStoredSession();
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin-dashboard' : '/'}
        replace
      />
    );
  }

  return children;
}

export default ProtectedRoute;
