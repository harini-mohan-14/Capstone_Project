export function clearStoredSession() {
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
}

export function getValidSessionUser() {
  const token = sessionStorage.getItem('token');
  const storedUser = sessionStorage.getItem('user');

  if (!token || !storedUser) {
    return null;
  }

  try {
    const user = JSON.parse(storedUser);

    if (
      user &&
      typeof user === 'object' &&
      !Array.isArray(user) &&
      ['user', 'admin'].includes(user.role)
    ) {
      return user;
    }
  } catch {
    // Malformed session data is treated as unauthenticated.
  }

  return null;
}
