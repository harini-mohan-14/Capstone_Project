import { Navigate } from 'react-router-dom';

function PublicRoute({ children }) {
  const token = sessionStorage.getItem('token');
  const storedUser = sessionStorage.getItem('user');

  if (!token || !storedUser) {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    return children;
  }

  let user;

  try {
    user = JSON.parse(storedUser);
  } catch {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    return children;
  }

  if (
    !user ||
    typeof user !== 'object' ||
    Array.isArray(user) ||
    !['user', 'admin'].includes(user.role)
  ) {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    return children;
  }

  return (
    <Navigate
      to={user.role === 'admin' ? '/admin-dashboard' : '/'}
      replace
    />
  );
}

export default PublicRoute; 