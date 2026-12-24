
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiUrl } from '../lib/api';
import './Login.css';

function Login({ adminMode = false }) {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.email || !formData.password) {
      setError('Please enter email and password');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        apiUrl(adminMode ? 'auth/admin/login' : 'auth/login'),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formData)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      const expectedRole = adminMode ? 'admin' : 'user';
      if (data.user?.role !== expectedRole) {
        throw new Error('Invalid email or password');
      }

      sessionStorage.setItem('token', data.token);
      sessionStorage.setItem('user', JSON.stringify(data.user));

      navigate(adminMode ? '/admin-dashboard' : '/', { replace: true });

    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">

        <div className="login-icon">
          ♻️
        </div>

        <h2>{adminMode ? 'Admin Login' : 'Welcome Back'}</h2>

        <p className="login-subtitle">
          {adminMode
            ? 'Sign in to manage waste reports'
            : 'Login to your Smart Waste Management account'}
        </p>

        {error && (
          <p className="error-message">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit}>

          <div className="form-group">
            <label>Email Address</label>

            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>

            <input
              type="password"
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>

        </form>

        {!adminMode && (
          <Link to="/admin-login" className="admin-login-link">
            Admin Login
          </Link>
        )}

        <p className="register-link">
          {adminMode ? (
            <>
              Need a user account? <Link to="/login">User Login</Link>
            </>
          ) : (
            <>
              Don&apos;t have an account?{' '}
              <Link to="/register">Register</Link>
            </>
          )}
        </p>

      </div>
    </div>
  );
}

export default Login;
