import { Navigate } from 'react-router-dom';
import {
  clearStoredSession,
  getValidSessionUser
} from '../lib/session';

function PublicRoute({ children }) {
  const user = getValidSessionUser();

  if (!user) {
    clearStoredSession();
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
