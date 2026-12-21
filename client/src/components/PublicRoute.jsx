import { Navigate } from 'react-router-dom';

function PublicRoute({ children }) {
  const token = sessionStorage.getItem('token');
  const storedUser = sessionStorage.getItem('user');

  if (!token || !storedUser) {
    return children;
  }

  let isStoredUserValid = false;

  try {
    JSON.parse(storedUser);
    isStoredUserValid = true;
  } catch {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
  }

  return isStoredUserValid ? <Navigate to="/" replace /> : children;
}

export default PublicRoute; 