
import { useEffect, useState } from 'react';
import { apiUrl } from '../lib/api';
import './AdminDashboard.css';

function formatFeedbackDate(value) {
  if (!value) return 'Date unavailable';

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleString();
}

function formatDateTimeLocal(value) {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function AdminDashboard() {
  const [reports, setReports] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [statsError, setStatsError] = useState('');
  const [statsLoading, setStatsLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [scheduleValues, setScheduleValues] = useState({});
  const [scheduleFeedback, setScheduleFeedback] = useState({});
  const [savingScheduleId, setSavingScheduleId] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadReports = async () => {
      try {
        const token = sessionStorage.getItem('token');

        const response = await fetch(
          apiUrl('reports'),
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          if (active) {
            setError(data.message || 'Unable to load reports');
          }
          return;
        }

        if (active) {
          setReports(data.reports);
          setError('');
        }
      } catch {
        if (active) setError('Unable to connect to server');
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadReports();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadDashboardStats = async () => {
      try {
        const token = sessionStorage.getItem('token');
        const response = await fetch(apiUrl('admin/dashboard'), {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        const data = await response.json();

        if (!response.ok) {
          if (active) {
            setStatsError(data.message || 'Unable to load dashboard totals');
          }
          return;
        }

        if (active) {
          setDashboardStats(data.stats);
          setStatsError('');
        }
      } catch {
        if (active) setStatsError('Unable to connect to server');
      } finally {
        if (active) setStatsLoading(false);
      }
    };

    void loadDashboardStats();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const fetchFeedback = async () => {
      try {
        const token = sessionStorage.getItem('token');

        const response = await fetch(
          apiUrl('collection-feedback/admin'),
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          setFeedbackError(
            data.message || 'Unable to load user feedback'
          );
          return;
        }

        setFeedbacks(data.feedbacks);
        setFeedbackError('');
      } catch {
        setFeedbackError('Unable to connect to server');
      } finally {
        setFeedbackLoading(false);
      }
    };

    fetchFeedback();
  }, []);

  const handleScheduleChange = (reportId, value) => {
    setScheduleValues((previousValues) => ({
      ...previousValues,
      [reportId]: value
    }));

    setScheduleFeedback((previousFeedback) => ({
      ...previousFeedback,
      [reportId]: null
    }));
  };

  const handleScheduleSave = async (report) => {
    const localDateTime = scheduleValues[report._id]
      ?? formatDateTimeLocal(report.collectionScheduledAt);

    const scheduledDate = new Date(localDateTime);

    if (!localDateTime || Number.isNaN(scheduledDate.getTime())) {
      setScheduleFeedback((previousFeedback) => ({
        ...previousFeedback,
        [report._id]: {
          type: 'error',
          message: 'Choose a valid collection date and time.'
        }
      }));
      return;
    }

    if (scheduledDate.getTime() <= Date.now()) {
      setScheduleFeedback((previousFeedback) => ({
        ...previousFeedback,
        [report._id]: {
          type: 'error',
          message: 'Collection date and time must be in the future.'
        }
      }));
      return;
    }

    setScheduleFeedback((previousFeedback) => ({
      ...previousFeedback,
      [report._id]: null
    }));

    setSavingScheduleId(report._id);

    try {
      const token = sessionStorage.getItem('token');

      const response = await fetch(
        apiUrl(`reports/${report._id}/schedule`),
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            scheduledAt: scheduledDate.toISOString()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setScheduleFeedback((previousFeedback) => ({
          ...previousFeedback,
          [report._id]: {
            type: 'error',
            message:
              data.message || 'Unable to save collection schedule'
          }
        }));
        return;
      }

      if (!data.report?.collectionScheduledAt) {
        setScheduleFeedback((previousFeedback) => ({
          ...previousFeedback,
          [report._id]: {
            type: 'error',
            message:
              'The server did not confirm the saved collection schedule.'
          }
        }));
        return;
      }

      setReports((previousReports) =>
        previousReports.map((item) =>
          item._id === report._id
            ? { ...item, ...data.report }
            : item
        )
      );

      setScheduleValues((previousValues) => ({
        ...previousValues,
        [report._id]: formatDateTimeLocal(
          data.report.collectionScheduledAt
        )
      }));

      setScheduleFeedback((previousFeedback) => ({
        ...previousFeedback,
        [report._id]: {
          type: 'success',
          message: 'Collection schedule saved successfully.'
        }
      }));
    } catch {
      setScheduleFeedback((previousFeedback) => ({
        ...previousFeedback,
        [report._id]: {
          type: 'error',
          message: 'Unable to connect to server. Please try again.'
        }
      }));
    } finally {
      setSavingScheduleId(null);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const token = sessionStorage.getItem('token');

      const response = await fetch(
        apiUrl(`reports/${id}/status`),
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to update status');
        return;
      }

      const previousReport = reports.find((report) => report._id === id);
      setReports((previousReports) =>
        previousReports.map((report) =>
          report._id === id
            ? { ...report, status: data.report.status }
            : report
        )
      );

      if (previousReport && previousReport.status !== status) {
        const wasCompleted = previousReport.status === 'Collected';
        const isCompleted = status === 'Collected';
        setDashboardStats((previousStats) => previousStats && ({
          ...previousStats,
          pendingReports: previousStats.pendingReports +
            Number(wasCompleted) - Number(isCompleted),
          completedReports: previousStats.completedReports +
            Number(isCompleted) - Number(wasCompleted)
        }));
      }

      setError('');
    } catch {
      setError('Unable to connect to server');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this report?')) {
      return;
    }

    try {
      const token = sessionStorage.getItem('token');

      const response = await fetch(
        apiUrl(`reports/${id}`),
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to delete report');
        return;
      }

      const deletedReport = reports.find((report) => report._id === id);
      setReports((previousReports) =>
        previousReports.filter((report) => report._id !== id)
      );

      if (deletedReport) {
        const wasCompleted = deletedReport.status === 'Collected';
        setDashboardStats((previousStats) => previousStats && ({
          ...previousStats,
          totalReports: Math.max(0, previousStats.totalReports - 1),
          pendingReports: Math.max(
            0,
            previousStats.pendingReports - Number(!wasCompleted)
          ),
          completedReports: Math.max(
            0,
            previousStats.completedReports - Number(wasCompleted)
          )
        }));
      }

      setError('');
    } catch {
      setError('Unable to connect to server');
    }
  };

  const filteredReports =
    filter === 'All'
      ? reports
      : reports.filter((report) => report.status === filter);

  const dashboardCount = (value) =>
    statsLoading ? '…' : (Number.isInteger(value) ? value : '—');

  return (
    <div className="admin-dashboard">
      <div className="admin-heading">
        <div className="admin-icon">♻️</div>
        <h2>Admin Dashboard</h2>
        <p>Manage and monitor waste collection reports.</p>
      </div>

      {error && <p className="error-message">{error}</p>}
      {statsError && <p className="error-message" role="alert">{statsError}</p>}

      <div className="dashboard-cards">
        <div className="dashboard-card total-card">
          <span>👥</span>
          <h3>Total Registered Users</h3>
          <p>{dashboardCount(dashboardStats?.totalUsers)}</p>
        </div>

        <div className="dashboard-card total-card">
          <span>📋</span>
          <h3>Total Reports</h3>
          <p>{dashboardCount(dashboardStats?.totalReports)}</p>
        </div>

        <div className="dashboard-card reported-card">
          <span>⏳</span>
          <h3>Pending Reports</h3>
          <p>{dashboardCount(dashboardStats?.pendingReports)}</p>
        </div>

        <div className="dashboard-card collected-card">
          <span>✅</span>
          <h3>Completed Reports</h3>
          <p>{dashboardCount(dashboardStats?.completedReports)}</p>
        </div>
      </div>

      <div className="reports-section">
        <h3>All Waste Reports</h3>

        <div className="filter-container">
          <label htmlFor="status-filter">Filter by Status:</label>

          <select
            id="status-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="Reported">Reported</option>
            <option value="In Progress">In Progress</option>
            <option value="Collected">Collected</option>
          </select>
        </div>

        {loading && (
          <p className="loading-message">Loading reports...</p>
        )}

        {!loading && filteredReports.length === 0 && (
          <p className="empty-admin-reports">No reports found.</p>
        )}

        <div className="admin-reports-list">
          {filteredReports.map((report) => (
            <div className="admin-report-card" key={report._id}>
              <h4>{report.area}</h4>

              <p>
                <strong>Landmark:</strong> {report.landmark}
              </p>

              <p>
                <strong>Description:</strong> {report.description}
              </p>

              <p>
                <strong>Waste Type:</strong> {report.wasteType}
              </p>

              <p>
                <strong>Reported By:</strong>{' '}
                {report.reportedBy?.name || 'Unknown'}
              </p>

              <p className="admin-status-line">
                <strong>Status:</strong>

                <span
                  className={`admin-status ${report.status
                    .toLowerCase()
                    .replace(' ', '-')}`}
                >
                  {report.status}
                </span>
              </p>

              <label>Update Status:</label>

              <select
                value={report.status}
                onChange={(e) =>
                  handleStatusChange(report._id, e.target.value)
                }
              >
                <option value="Reported">Reported</option>
                <option value="In Progress">In Progress</option>
                <option value="Collected">Collected</option>
              </select>

              <div className="collection-schedule-controls">
                <h5>Collection Schedule</h5>

                {report.collectionScheduledAt && (
                  <p>
                    Current schedule:{' '}
                    {formatFeedbackDate(report.collectionScheduledAt)}
                  </p>
                )}

                {report.status === 'Collected' ? (
                  <p>
                    Scheduling is unavailable for collected reports.
                  </p>
                ) : (
                  <>
                    <label htmlFor={`collection-schedule-${report._id}`}>
                      Collection date and time
                    </label>

                    <input
                      id={`collection-schedule-${report._id}`}
                      type="datetime-local"
                      min={formatDateTimeLocal(new Date())}
                      disabled={savingScheduleId === report._id}
                      value={
                        scheduleValues[report._id]
                        ?? formatDateTimeLocal(report.collectionScheduledAt)
                      }
                      onChange={(event) =>
                        handleScheduleChange(
                          report._id,
                          event.target.value
                        )
                      }
                    />

                    <button
                      type="button"
                      className="schedule-save-button"
                      disabled={savingScheduleId !== null}
                      onClick={() => handleScheduleSave(report)}
                    >
                      {savingScheduleId === report._id
                        ? 'Saving...'
                        : report.collectionScheduledAt
                          ? 'Update Schedule'
                          : 'Schedule Collection'}
                    </button>

                    {savingScheduleId === report._id && (
                      <p
                        className="schedule-feedback schedule-feedback-saving"
                        role="status"
                      >
                        Saving collection schedule...
                      </p>
                    )}

                    {scheduleFeedback[report._id] && (
                      <p
                        className={`schedule-feedback schedule-feedback-${scheduleFeedback[report._id].type}`}
                        role={
                          scheduleFeedback[report._id].type === 'error'
                            ? 'alert'
                            : 'status'
                        }
                      >
                        {scheduleFeedback[report._id].message}
                      </p>
                    )}
                  </>
                )}
              </div>

              <button
                type="button"
                className="admin-delete-button"
                onClick={() => handleDelete(report._id)}
              >
                Delete Report
              </button>
            </div>
          ))}
        </div>
      </div>

      <section
        className="feedback-section"
        aria-labelledby="admin-feedback-heading"
      >
        <h3 id="admin-feedback-heading">
          User Collection Feedback
        </h3>

        {feedbackError && (
          <p className="error-message" role="alert">
            {feedbackError}
          </p>
        )}

        {feedbackLoading ? (
          <p className="loading-message">
            Loading user feedback...
          </p>
        ) : feedbackError ? null : feedbacks.length === 0 ? (
          <p className="empty-admin-reports">
            No user feedback available yet.
          </p>
        ) : (
          <div className="admin-feedback-table-wrapper">
            <table className="admin-feedback-table">
              <thead>
                <tr>
                  <th scope="col">User</th>
                  <th scope="col">Report Area</th>
                  <th scope="col">Rating</th>
                  <th scope="col">Feedback</th>
                  <th scope="col">Submitted</th>
                </tr>
              </thead>

              <tbody>
                {feedbacks.map((feedback) => (
                  <tr key={feedback._id}>
                    <td>
                      {feedback.submittedBy?.name || 'Unknown user'}
                    </td>

                    <td>
                      {feedback.report?.area || 'Report unavailable'}
                    </td>

                    <td>
                      <span
                        className="admin-feedback-rating"
                        aria-label={`${feedback.rating} out of 5 stars`}
                      >
                        <span aria-hidden="true">
                          {'★'.repeat(feedback.rating)}
                          {'☆'.repeat(5 - feedback.rating)}
                        </span>

                        <span>{feedback.rating}/5</span>
                      </span>
                    </td>

                    <td className="admin-feedback-comment">
                      {feedback.comment}
                    </td>

                    <td>
                      {formatFeedbackDate(feedback.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminDashboard;
