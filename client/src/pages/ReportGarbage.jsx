
import { useState } from 'react';
import './ReportGarbage.css';

function ReportGarbage() {
  const [area, setArea] = useState('');
  const [landmark, setLandmark] = useState('');
  const [description, setDescription] = useState('');
  const [wasteType, setWasteType] = useState('Household');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    const token = sessionStorage.getItem('token');

    try {
      const response = await fetch('https://smart-waste-backend-l5us.onrender.com/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          area,
          landmark,
          description,
          wasteType,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to submit report');
        return;
      }

      setMessage('Waste report submitted successfully!');
      setArea('');
      setLandmark('');
      setDescription('');
      setWasteType('Household');
    } catch {
      setError('Unable to connect to server. Please try again.');
    }
  };

  return (
    <div className="report-container">
      <form className="report-form" onSubmit={handleSubmit}>
        <div className="report-icon">♻️</div>

        <h2>Report Garbage</h2>
        <p className="report-subtitle">
          Help keep your surroundings clean.
        </p>

        {message && <p className="success-message">{message}</p>}
        {error && <p className="error-message">{error}</p>}

        <label htmlFor="area">Area</label>
        <input
          id="area"
          type="text"
          placeholder="Enter area name"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          required
        />

        <label htmlFor="landmark">Landmark</label>
        <input
          id="landmark"
          type="text"
          placeholder="Enter nearby landmark"
          value={landmark}
          onChange={(e) => setLandmark(e.target.value)}
          required
        />

        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          placeholder="Describe the garbage problem"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          minLength={10}
          required
        />

        <label htmlFor="wasteType">Waste Type</label>
        <select
          id="wasteType"
          value={wasteType}
          onChange={(e) => setWasteType(e.target.value)}
        >
          <option value="Household">Household</option>
          <option value="Plastic">Plastic</option>
          <option value="Construction">Construction</option>
          <option value="Other">Other</option>
        </select>

        <button type="submit">Submit Report</button>
      </form>
    </div>
  );
}

export default ReportGarbage;
