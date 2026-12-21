import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import './Sidebar.css';

const userItems = [
  { label: 'Dashboard', to: '/', icon: '🏠', end: true },
  { label: 'Submit Waste Report', to: '/report-garbage', icon: '📝' },
  { label: 'My Reports', to: '/my-reports', icon: '📋' },
  { label: 'Report History', to: '/report-history', icon: '🕘' },
  { label: 'Notifications', to: '/notifications', icon: '🔔' },
  { label: 'Collection Schedule', to: '/collection-schedule', icon: '🚛' },
  { label: 'Waste Analytics', to: '/waste-analytics', icon: '📊' },
  { label: 'Feedback', to: '/eco-hub#feedback-heading', icon: '💬' },
  { label: 'Profile', to: '/profile', icon: '👤' }
];

const adminItems = [
  { label: 'Dashboard', to: '/admin-dashboard', icon: '🏠', end: true },
  { label: 'Report History', to: '/report-history', icon: '🕘' },
  { label: 'Notifications', to: '/notifications', icon: '🔔' },
  { label: 'Collection Schedule', to: '/collection-schedule', icon: '🚛' },
  { label: 'Waste Analytics', to: '/waste-analytics', icon: '📊' },
  { label: 'Profile', to: '/profile', icon: '👤' }
];

function Sidebar({ user, onLogout }) {
  const [isOpen, setIsOpen] = useState(false);
  const items = user.role === 'admin' ? adminItems : userItems;
  const dashboardPath = user.role === 'admin' ? '/admin-dashboard' : '/';

  const closeSidebar = () => setIsOpen(false);

  return (
    <div className={`sidebar-shell${isOpen ? ' sidebar-open' : ''}`}>
      <button
        type="button"
        className="sidebar-toggle"
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={isOpen}
        aria-controls="app-sidebar"
        onClick={() => setIsOpen((open) => !open)}
      >
        <span aria-hidden="true">{isOpen ? '✕' : '☰'}</span>
      </button>

      {isOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={closeSidebar}
        />
      )}

      <aside className={`app-sidebar${isOpen ? ' is-open' : ''}`} id="app-sidebar">
        <Link
          to={dashboardPath}
          className="sidebar-brand"
          onClick={closeSidebar}
        >
          <span className="sidebar-brand-icon" aria-hidden="true">♻</span>
          <span>Smart Waste</span>
        </Link>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {items.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `sidebar-link${isActive ? ' active' : ''}`
              }
              onClick={closeSidebar}
            >
              <span className="sidebar-link-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          className="sidebar-link sidebar-logout"
          onClick={onLogout}
        >
          <span className="sidebar-link-icon" aria-hidden="true">↪</span>
          <span>Logout</span>
        </button>
      </aside>
    </div>
  );
}

export default Sidebar;
