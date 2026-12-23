import { useEffect, useMemo, useState } from 'react';
import { apiUrl } from '../lib/api';
import './SidebarPages.css';

const reportStatuses = ['Reported', 'In Progress', 'Collected'];

function getStoredUser() {
  try {
    return JSON.parse(sessionStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
}

function formatDate(value) {
  if (!value) return 'Date unavailable';

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString();
}

function formatScheduleDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString();
}

function formatScheduleTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Time unavailable'
    : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function SidebarPages({ page }) {
  const user = getStoredUser();
  const role = user?.role;
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedArea, setSelectedArea] = useState('');

  const needsReports = ['history', 'notifications', 'analytics', 'schedule', 'profile'].includes(page);

  useEffect(() => {
    if (!needsReports) return undefined;

    let active = true;
    let requestInProgress = false;

    const fetchReports = async () => {
      if (requestInProgress) return;
      requestInProgress = true;
      setLoading(true);
      setError('');

      try {
        const endpoint = role === 'admin'
          ? apiUrl('reports')
          : apiUrl('reports/my');
        const response = await fetch(endpoint, {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem('token')}`
          }
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load reports');
        }

        if (!Array.isArray(data.reports)) {
          throw new Error('Unable to load reports: unexpected response from server');
        }

        if (active) setReports(data.reports);
      } catch (requestError) {
        if (active) {
          setError(requestError.message || 'Unable to connect to server');
        }
      } finally {
        requestInProgress = false;
        if (active) setLoading(false);
      }
    };

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') fetchReports();
    };

    fetchReports();
    if (page === 'schedule') {
      window.addEventListener('focus', fetchReports);
      document.addEventListener('visibilitychange', refreshWhenVisible);
    }

    return () => {
      active = false;
      if (page === 'schedule') {
        window.removeEventListener('focus', fetchReports);
        document.removeEventListener('visibilitychange', refreshWhenVisible);
      }
    };
  }, [needsReports, page, role]);

  const scheduledReports = useMemo(
    () => reports.filter((report) => {
      if (!report.collectionScheduledAt) return false;
      return !Number.isNaN(new Date(report.collectionScheduledAt).getTime());
    }),
    [reports]
  );

  const scheduleAreas = useMemo(
    () => [...new Set(scheduledReports.map((report) => report.area).filter(Boolean))],
    [scheduledReports]
  );

  const visibleSchedules = selectedArea
    ? scheduledReports.filter((report) => report.area === selectedArea)
    : scheduledReports;

  const reportsByRecentUpdate = useMemo(
    () => [...reports].sort(
      (first, second) =>
        new Date(second.updatedAt || second.date) - new Date(first.updatedAt || first.date)
    ),
    [reports]
  );

  const countsByStatus = (status) =>
    reports.filter((report) => report.status === status).length;

  const wasteTypeCounts = useMemo(() => {
    const counts = new Map();
    reports.forEach((report) => {
      const wasteType = report.wasteType || 'Unspecified';
      counts.set(wasteType, (counts.get(wasteType) || 0) + 1);
    });
    return [...counts.entries()].sort((first, second) => second[1] - first[1]);
  }, [reports]);

  const titleByPage = {
    history: 'Report History',
    notifications: 'Notifications',
    schedule: 'Collection Schedule',
    analytics: 'Waste Analytics',
    profile: 'Profile'
  };

  const descriptionByPage = {
    history: role === 'admin'
      ? 'Review submitted reports across the system.'
      : 'Review the reports you have submitted.',
    notifications: 'A current status summary based on your waste reports.',
    schedule: role === 'admin'
      ? 'View collection schedules for reports across the system.'
      : 'View collection schedules for your submitted reports.',
    analytics: role === 'admin'
      ? 'A summary of all waste reports in the system.'
      : 'A summary of your submitted waste reports.',
    profile: 'Your account information.'
  };

  if (page === 'profile') {
    const profileName = user?.name || 'Name unavailable';
    const profileEmail = user?.email || 'Email unavailable';
    const profileRole = role === 'admin'
      ? 'Admin'
      : role === 'user'
        ? 'User'
        : 'Not available';
    const initials = user?.name
      ?.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || '?';
    const reportActivity = [
      {
        key: 'total',
        label: role === 'admin' ? 'Total system reports' : 'Total reports submitted',
        value: reports.length,
        icon: '▤'
      },
      {
        key: 'collected',
        label: 'Collected',
        value: countsByStatus('Collected'),
        icon: '✓'
      },
      {
        key: 'in-progress',
        label: 'In Progress',
        value: countsByStatus('In Progress'),
        icon: '↗'
      },
      {
        key: 'reported',
        label: 'Reported',
        value: countsByStatus('Reported'),
        icon: '•'
      }
    ];

    return (
      <main className="sidebar-page profile-page">
        <PageHeading title={titleByPage[page]} description={descriptionByPage[page]} />
        <section className="profile-overview-section" aria-labelledby="profile-overview-heading">
          <header className="profile-section-heading">
            <span>YOUR ACCOUNT</span>
            <h2 id="profile-overview-heading">Profile Summary</h2>
            <p>Your profile details and account information.</p>
          </header>

          <section className="sidebar-page-card profile-hero" aria-label="Profile summary">
            <div className="profile-avatar" aria-hidden="true">{initials}</div>
            <div className="profile-hero-copy">
              <span className="profile-eyebrow">Smart Waste member</span>
              <h2>{profileName}</h2>
              <p>{profileEmail}</p>
            </div>
            <span className={`profile-role-badge ${role === 'admin' ? 'admin' : ''}`}>
              {profileRole}
            </span>
          </section>

          <div className="profile-content">
            <section className="sidebar-page-card profile-card">
              <header className="profile-card-heading">
                <span aria-hidden="true">👤</span>
                <div>
                  <h2>Personal Details</h2>
                  <p>Information from your signed-in account</p>
                </div>
              </header>
              <div className="profile-detail-row">
                <span className="profile-detail-label">
                  <ProfileFieldIcon type="name" />
                  <span>Full Name</span>
                </span>
                <strong>{profileName}</strong>
              </div>
              <div className="profile-detail-row">
                <span className="profile-detail-label">
                  <ProfileFieldIcon type="email" />
                  <span>Email Address</span>
                </span>
                <strong>{profileEmail}</strong>
              </div>
            </section>

            <section className="sidebar-page-card profile-card profile-account-card">
              <header className="profile-card-heading">
                <span aria-hidden="true">♻️</span>
                <div>
                  <h2>Account Details</h2>
                  <p>Account identifiers and access role</p>
                </div>
              </header>
              <div className="profile-detail-row">
                <span className="profile-detail-label">
                  <ProfileFieldIcon type="role" />
                  <span>Account Role</span>
                </span>
                <strong>{profileRole}</strong>
              </div>
              <div className="profile-detail-row">
                <span className="profile-detail-label">
                  <ProfileFieldIcon type="id" />
                  <span>Account ID</span>
                </span>
                <code>{user?.id || user?._id || 'Not available'}</code>
              </div>
              <p className="profile-readonly-note">
                Profile information is shown from your signed-in account.
              </p>
            </section>
          </div>
        </section>

        <section className="profile-activity-section" aria-labelledby="profile-activity-heading">
          <header className="profile-section-heading">
            <span>REPORTS</span>
            <h2 id="profile-activity-heading">Account Activity</h2>
            <p>
              {role === 'admin'
                ? 'Live report status totals across the system.'
                : 'Live report status totals for your submissions.'}
            </p>
          </header>
          {loading ? (
            <p className="profile-activity-state" role="status">Loading report activity...</p>
          ) : error ? (
            <p className="sidebar-page-error" role="alert">{error}</p>
          ) : (
            <div className="profile-activity-grid">
              {reportActivity.map((activity) => (
                <article
                  className={`profile-activity-card ${activity.key}`}
                  key={activity.key}
                >
                  <span className="profile-activity-icon" aria-hidden="true">
                    {activity.icon}
                  </span>
                  <span className="profile-activity-label">{activity.label}</span>
                  <strong className="profile-activity-value">{activity.value}</strong>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    );
  }

  if (page === 'schedule') {
    return (
      <main className="sidebar-page">
        <PageHeading title={titleByPage[page]} description={descriptionByPage[page]} />
        {loading ? (
          <p className="sidebar-empty-state">Loading collection schedules...</p>
        ) : error ? (
          <p className="sidebar-page-error" role="alert">{error}</p>
        ) : scheduledReports.length > 0 ? (
          <section className="sidebar-page-card">
            <label className="sidebar-page-label" htmlFor="sidebar-schedule-area">
              Choose your area
            </label>
            <select
              id="sidebar-schedule-area"
              className="sidebar-page-input"
              value={selectedArea}
              onChange={(event) => setSelectedArea(event.target.value)}
            >
              <option value="">All areas</option>
              {scheduleAreas.map((area) => (
                <option key={area} value={area}>{area}</option>
              ))}
            </select>
            <div className="sidebar-schedule-list">
              {visibleSchedules.map((report) => (
                <article
                  className="sidebar-schedule-item"
                  key={report._id}
                >
                  <p><strong>Report ID</strong><span>{report._id}</span></p>
                  <p><strong>Area</strong><span>{report.area}</span></p>
                  <p><strong>Landmark</strong><span>{report.landmark}</span></p>
                  <p><strong>Waste Type</strong><span>{report.wasteType}</span></p>
                  <p>
                    <strong>Collection Date</strong>
                    <span>{formatScheduleDate(report.collectionScheduledAt)}</span>
                  </p>
                  <p>
                    <strong>Collection Time</strong>
                    <span>{formatScheduleTime(report.collectionScheduledAt)}</span>
                  </p>
                  <p><strong>Current Report Status</strong><span>{report.status}</span></p>
                </article>
              ))}
            </div>
          </section>
        ) : (
          <p className="sidebar-empty-state">
            No collection schedules available yet.
          </p>
        )}
      </main>
    );
  }

  return (
    <main className="sidebar-page">
      <PageHeading title={titleByPage[page]} description={descriptionByPage[page]} />
      {error && <p className="sidebar-page-error" role="alert">{error}</p>}
      {loading ? (
        <p className="sidebar-empty-state">Loading report information...</p>
      ) : page === 'history' ? (
        reports.length > 0 ? (
          <div className="sidebar-report-list">
            {reports.map((report) => (
              <article className="sidebar-page-card sidebar-report" key={report._id}>
                <div>
                  <h2>{report.area}</h2>
                  <p>{report.description}</p>
                </div>
                <div className="sidebar-report-meta">
                  <span className={`sidebar-status ${report.status.toLowerCase().replace(' ', '-')}`}>
                    {report.status}
                  </span>
                  <span>{formatDate(report.date)}</span>
                  {role === 'admin' && (
                    <span>Reported by {report.reportedBy?.name || 'Unknown'}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="sidebar-empty-state">No report history available yet.</p>
        )
      ) : page === 'notifications' ? (
        <section className="sidebar-report-list">
          <p className="sidebar-notice-note">
            These updates reflect current report statuses; the application does not store a separate notification inbox.
          </p>
          {reportsByRecentUpdate.length > 0 ? (
            reportsByRecentUpdate.map((report) => (
              <article className="sidebar-page-card sidebar-notice" key={report._id}>
                <span className="sidebar-notice-icon" aria-hidden="true">🔔</span>
                <div>
                  <h2>{report.area}</h2>
                  <p>
                    {report.status === 'Collected'
                      ? 'Collection is complete.'
                      : report.status === 'In Progress'
                        ? 'Collection is in progress.'
                        : 'Your report has been received.'}
                  </p>
                  <small>{formatDate(report.updatedAt || report.date)}</small>
                </div>
              </article>
            ))
          ) : (
            <p className="sidebar-empty-state">No report updates available yet.</p>
          )}
        </section>
      ) : (
        <section className="sidebar-analytics">
          <div className="sidebar-analytics-cards">
            <MetricCard label="Total Reports" value={reports.length} />
            {reportStatuses.map((status) => (
              <MetricCard
                key={status}
                label={status}
                value={countsByStatus(status)}
              />
            ))}
          </div>
          <div className="sidebar-page-card sidebar-waste-types">
            <h2>Reports by Waste Type</h2>
            {wasteTypeCounts.length > 0 ? (
              wasteTypeCounts.map(([wasteType, count]) => (
                <div className="sidebar-analytics-row" key={wasteType}>
                  <div className="sidebar-analytics-label">
                    <span>{wasteType}</span>
                    <strong>{count}</strong>
                  </div>
                  <div
                    className="sidebar-analytics-track"
                    role="img"
                    aria-label={`${wasteType}: ${count} reports`}
                  >
                    <span
                      style={{
                        width: `${(count / Math.max(...wasteTypeCounts.map((entry) => entry[1]))) * 100}%`
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="sidebar-empty-state">No waste report data available yet.</p>
            )}
          </div>
        </section>
      )}
    </main>
  );
}

function PageHeading({ title, description }) {
  return (
    <header className="sidebar-page-heading">
      <span className="sidebar-page-kicker">SMART WASTE MANAGEMENT</span>
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  );
}

function MetricCard({ label, value }) {
  return (
    <article className="sidebar-page-card sidebar-metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function ProfileFieldIcon({ type }) {
  const iconPaths = {
    name: (
      <>
        <circle cx="12" cy="8" r="3.2" />
        <path d="M5.5 19c.6-3.1 2.8-4.8 6.5-4.8s5.9 1.7 6.5 4.8" />
      </>
    ),
    email: (
      <>
        <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
        <path d="m4.5 7 7.5 5.5L19.5 7" />
      </>
    ),
    role: (
      <>
        <path d="M12 3.5 19 6v5.2c0 4.3-2.6 7.5-7 9.3-4.4-1.8-7-5-7-9.3V6l7-2.5Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    id: (
      <>
        <rect x="3.5" y="5" width="17" height="14" rx="2" />
        <circle cx="8.5" cy="10" r="1.5" />
        <path d="M6.5 15c.4-1.3 1-1.9 2-1.9s1.6.6 2 1.9M13 10h4M13 14h4" />
      </>
    )
  };

  return (
    <svg
      className="profile-detail-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[type]}
    </svg>
  );
}

export default SidebarPages;
