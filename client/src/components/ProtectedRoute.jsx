
import { Navigate } from 'react-router-dom';

function ProtectedRoute({ children, allowedRole }) {
  const token = sessionStorage.getItem('token');
  const storedUser = sessionStorage.getItem('user');

  if (!token || !storedUser) {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    return <Navigate to="/login" replace />;
  }

  let user;

  try {
    user = JSON.parse(storedUser);
  } catch {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    return <Navigate to="/login" replace />;
  }

  if (
    !user ||
    typeof user !== 'object' ||
    Array.isArray(user) ||
    !['user', 'admin'].includes(user.role)
  ) {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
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
