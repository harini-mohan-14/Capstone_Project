
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useNavigate,
  useLocation,
  Navigate
} from 'react-router-dom';

import './App.css';

import Login from './pages/Login';
import Register from './pages/Register';
import ReportGarbage from './pages/ReportGarbage';
import MyReports from './pages/MyReports';
import AdminDashboard from './pages/AdminDashboard';
import EcoHub from './pages/EcoHub';
import SidebarPages from './pages/SidebarPages';

import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';
import Sidebar from './components/Sidebar';

function getStoredUser() {
  try {
    const storedUser = sessionStorage.getItem('user');
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    return null;
  }
}

function PublicNavbar() {
  return (
    <nav className="navbar">
      <Link to="/login" className="brand">
        <span className="brand-icon">♻</span>
        <h2>Smart Waste</h2>
      </Link>

      <div className="nav-links">
        <Link to="/login">Login</Link>
        <Link to="/admin-login">Admin Login</Link>
        <Link to="/register" className="nav-register">
          Register
        </Link>
      </div>
    </nav>
  );
}

function Home() {
  const user = getStoredUser();

  return (
    <main className="home-page">
      <section className="hero-section">
        <div className="hero-content">
          <span className="hero-label">
            ♻ A GREENER TOMORROW
          </span>

          <h1>
            Smart Waste
            <span> Management System</span>
          </h1>

          <p>
            Welcome to Smart Waste Management System.
            Report garbage-filled areas and help keep
            our surroundings clean.
          </p>

          <div className="hero-buttons">
            {user?.role === 'user' && (
              <>
                <Link to="/report-garbage" className="btn">
                  Report Garbage
                </Link>

                <Link to="/my-reports" className="btn btn-secondary">
                  My Reports
                </Link>
              </>
            )}

            {user?.role === 'admin' && (
              <Link to="/admin-dashboard" className="btn">
                Admin Dashboard
              </Link>
            )}
          </div>
        </div>

        <div className="hero-image">
          <div className="eco-illustration">
            <span className="eco-globe">🌍</span>
            <span className="eco-tree">🌳</span>
            <span className="eco-recycle">♻️</span>
            <span className="eco-plant">🌱</span>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="features-section">
        <div className="section-heading">
          <span>OUR FEATURES</span>
          <h2>Making Waste Management Easier</h2>
          <p>
            Small actions today create a cleaner tomorrow.
          </p>
        </div>

        <div className="features">
          <div className="feature-card">
            <div className="feature-icon">👥</div>
            <h3>User Friendly</h3>
            <p>
              Easily report garbage-filled areas in your surroundings.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🔒</div>
            <h3>Secure Access</h3>
            <p>
              Secure login for users and administrators.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Track Progress</h3>
            <p>
              Check your reports and follow their collection status.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🌿</div>
            <h3>Greener Tomorrow</h3>
            <p>
              Work together towards a cleaner and healthier environment.
            </p>
          </div>
        </div>
      </section>

      <footer className="home-footer">
        <h2>A Clean City... A Healthy Life...</h2>
        <p>
          Let's make our surroundings clean, green and beautiful.
        </p>
      </footer>
    </main>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />

      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />

      <Route
        path="/admin-login"
        element={
          <PublicRoute>
            <Login adminMode />
          </PublicRoute>
        }
      />

      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      <Route
        path="/report-garbage"
        element={
          <ProtectedRoute allowedRole="user">
            <ReportGarbage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-reports"
        element={
          <ProtectedRoute allowedRole="user">
            <MyReports />
          </ProtectedRoute>
        }
      />

      <Route
        path="/eco-hub"
        element={
          <ProtectedRoute allowedRole="user">
            <EcoHub />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin-dashboard"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/report-history"
        element={
          <ProtectedRoute>
            <SidebarPages page="history" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <SidebarPages page="notifications" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/collection-schedule"
        element={
          <ProtectedRoute>
            <SidebarPages page="schedule" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/waste-analytics"
        element={
          <ProtectedRoute>
            <SidebarPages page="analytics" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <SidebarPages page="profile" />
          </ProtectedRoute>
        }
      />

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getStoredUser();

  const handleLogout = () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

  return (
    <div className="website-background" data-route={location.pathname}>
      {user ? (
        <div className="authenticated-layout">
          <Sidebar user={user} onLogout={handleLogout} />
          <div className="authenticated-content">
            <AppRoutes />
          </div>
        </div>
      ) : (
        <>
          <PublicNavbar />
          <div className="website-content">
            <AppRoutes />
          </div>
        </>
      )}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
