
import { useEffect, useState } from 'react';
import './MyReports.css';

function formatScheduledDateTime(value) {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return `${date.toLocaleDateString()} at ${date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit'
  })}`;
}

function MyReports() {
  const [reports, setReports] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    area: '',
    landmark: '',
    description: '',
    wasteType: 'Household'
  });

  useEffect(() => {
    let active = true;

    const loadReports = async () => {
      try {
        const token = sessionStorage.getItem('token');

        const response = await fetch(
          'https://smart-waste-backend-l5us.onrender.com/api/reports/my',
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

        if (active) setReports(data.reports);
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

  const handleEditClick = (report) => {
    setEditingId(report._id);

    setEditForm({
      area: report.area,
      landmark: report.landmark,
      description: report.description,
      wasteType: report.wasteType
    });

    setError('');
  };

  const handleEditChange = (e) => {
    setEditForm({
      ...editForm,
      [e.target.name]: e.target.value
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const token = sessionStorage.getItem('token');

      const response = await fetch(
        `https://smart-waste-backend-l5us.onrender.com/api/reports/my/${editingId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(editForm)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to update report');
        return;
      }

      setReports((previousReports) =>
        previousReports.map((report) =>
          report._id === editingId
            ? { ...report, ...data.report }
            : report
        )
      );

      setEditingId(null);
    } catch {
      setError('Unable to connect to server');
    }
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this report?'
    );

    if (!confirmDelete) return;

    try {
      const token = sessionStorage.getItem('token');

      const response = await fetch(
        `https://smart-waste-backend-l5us.onrender.com/api/reports/my/${id}`,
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

      setReports((previousReports) =>
        previousReports.filter((report) => report._id !== id)
      );

      setError('');
    } catch {
      setError('Unable to connect to server');
    }
  };

  return (
    <div className="my-reports-container">
      <div className="my-reports-heading">
        <div className="my-reports-icon">♻️</div>
        <h2>My Waste Reports</h2>
        <p>View and manage your submitted garbage reports.</p>
      </div>

      {loading && (
        <p className="loading-message">Loading reports...</p>
      )}

      {error && (
        <p className="error-message">{error}</p>
      )}

      {!loading && reports.length === 0 && (
        <div className="empty-reports">
          <span>🌱</span>
          <h3>No Waste Reports Found</h3>
          <p>Your submitted reports will appear here.</p>
        </div>
      )}

      <div className="reports-list">
        {reports.map((report) => (
          <div className="report-card" key={report._id}>
            <div className="report-card-heading">
              <h3>{report.area}</h3>

              <span
                className={`status ${report.status.toLowerCase().replace(' ', '-')}`}
              >
                {report.status}
              </span>
            </div>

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
              <strong>Date:</strong>{' '}
              {new Date(report.date).toLocaleDateString()}
            </p>

            {report.collectionScheduledAt && (
              <p className="collection-schedule-notice" role="status">
                Your waste collection is scheduled for{' '}
                {formatScheduledDateTime(report.collectionScheduledAt)}.
              </p>
            )}

            {report.status === 'Reported' && (
              <div className="report-actions">
                <button
                  type="button"
                  className="edit-button"
                  onClick={() => handleEditClick(report)}
                >
                  Edit Report
                </button>

                <button
                  type="button"
                  className="delete-button"
                  onClick={() => handleDelete(report._id)}
                >
                  Delete Report
                </button>
              </div>
            )}

            {editingId === report._id && (
              <form
                className="edit-report-form"
                onSubmit={handleUpdate}
              >
                <h3>Edit Waste Report</h3>

                <label>Area</label>
                <input
                  type="text"
                  name="area"
                  value={editForm.area}
                  onChange={handleEditChange}
                  required
                />

                <label>Landmark</label>
                <input
                  type="text"
                  name="landmark"
                  value={editForm.landmark}
                  onChange={handleEditChange}
                  required
                />

                <label>Description</label>
                <textarea
                  name="description"
                  value={editForm.description}
                  onChange={handleEditChange}
                  minLength={10}
                  required
                />

                <label>Waste Type</label>
                <select
                  name="wasteType"
                  value={editForm.wasteType}
                  onChange={handleEditChange}
                >
                  <option value="Household">Household</option>
                  <option value="Plastic">Plastic</option>
                  <option value="Construction">Construction</option>
                  <option value="Other">Other</option>
                </select>

                <button type="submit" className="edit-button">
                  Save Changes
                </button>

                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setEditingId(null)}
                >
                  Cancel
                </button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default MyReports;
