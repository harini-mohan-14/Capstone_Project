import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import collectionSchedules from '../data/collectionSchedules';
import { apiUrl } from '../lib/api';
import './EcoHub.css';

const POINTS_PER_COLLECTION = 10;

const badges = [
  { reports: 1, name: 'First Green Step', icon: '🌱' },
  { reports: 5, name: 'Eco Guardian', icon: '🌿' },
  { reports: 10, name: 'Planet Champion', icon: '🌍' }
];

const quizQuestions = [
  {
    question: 'Which item belongs in a recycling bin?',
    options: ['Clean paper', 'Food scraps mixed with plastic', 'Used tissues'],
    answer: 0
  },
  {
    question: 'What is a good way to reduce single-use plastic?',
    options: ['Use a reusable bottle', 'Take extra plastic bags', 'Burn plastic waste'],
    answer: 0
  },
  {
    question: 'Where should household batteries be disposed of?',
    options: ['In a designated battery collection point', 'In a garden', 'In regular food waste'],
    answer: 0
  },
  {
    question: 'What does composting turn food scraps into?',
    options: ['Useful soil nutrients', 'New plastic', 'Metal'],
    answer: 0
  },
  {
    question: 'Why should waste be separated?',
    options: [
      'It helps recycling and safe disposal',
      'It makes all waste disappear',
      'It increases landfill waste'
    ],
    answer: 0
  }
];

function getStoredUser() {
  try {
    return JSON.parse(sessionStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
}

function EcoHub() {
  const location = useLocation();
  const [reports, setReports] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [reportId, setReportId] = useState('');
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [answers, setAnswers] = useState(
    quizQuestions.map(() => '')
  );
  const [quizScore, setQuizScore] = useState(null);
  const [quizMessage, setQuizMessage] = useState('');
  const [selectedArea, setSelectedArea] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      const token = sessionStorage.getItem('token');

      try {
        const [reportsResponse, feedbackResponse] = await Promise.all([
          fetch(apiUrl('reports/my'), {
            headers: { Authorization: `Bearer ${token}` }
          }),
          fetch(apiUrl('collection-feedback/mine'), {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);

        const reportsData = await reportsResponse.json();
        const feedbackData = await feedbackResponse.json();

        if (!reportsResponse.ok) {
          throw new Error(reportsData.message || 'Unable to load your reports');
        }

        if (!feedbackResponse.ok) {
          throw new Error(feedbackData.message || 'Unable to load your feedback');
        }

        setReports(reportsData.reports);
        setFeedbacks(feedbackData.feedbacks);
      } catch (error) {
        setLoadError(error.message || 'Unable to connect to server');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    if (!location.hash) return;

    document
      .getElementById(location.hash.slice(1))
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.hash]);

  const collectedReports = useMemo(
    () => reports.filter((report) => report.status === 'Collected'),
    [reports]
  );

  const earnedReports = useMemo(
    () => reports.filter(
      (report) => report.ecoPointsAwarded || report.status === 'Collected'
    ),
    [reports]
  );

  const existingFeedbackReportIds = useMemo(
    () => new Set(feedbacks.map((feedback) => feedback.report)),
    [feedbacks]
  );

  const eligibleReports = collectedReports.filter(
    (report) => !existingFeedbackReportIds.has(report._id)
  );

  const totalPoints = earnedReports.length * POINTS_PER_COLLECTION;

  const scheduleEntries = useMemo(() => {
    const reportSchedules = reports
      .filter((report) => report.collectionScheduledAt)
      .map((report) => {
        const scheduledAt = new Date(report.collectionScheduledAt);

        return {
          area: report.area,
          day: scheduledAt.toLocaleDateString(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }),
          time: scheduledAt.toLocaleTimeString(undefined, {
            hour: 'numeric',
            minute: '2-digit'
          }),
          wasteTypes: report.wasteType ? [report.wasteType] : []
        };
      });

    return [...collectionSchedules, ...reportSchedules];
  }, [reports]);

  const scheduleAreas = useMemo(
    () => [...new Set(scheduleEntries.map((schedule) => schedule.area))],
    [scheduleEntries]
  );

  const visibleSchedules = selectedArea
    ? scheduleEntries.filter((schedule) => schedule.area === selectedArea)
    : scheduleEntries;

  const handleAnswerChange = (questionIndex, value) => {
    setAnswers((previousAnswers) =>
      previousAnswers.map((answer, index) =>
        index === questionIndex ? value : answer
      )
    );
    setQuizMessage('');
  };

  const handleQuizSubmit = (event) => {
    event.preventDefault();

    if (answers.some((answer) => answer === '')) {
      setQuizMessage('Please answer every question before checking your score.');
      return;
    }

    const score = quizQuestions.reduce(
      (total, question, index) =>
        total + (Number(answers[index]) === question.answer ? 1 : 0),
      0
    );

    setQuizScore(score);
    setQuizMessage(`You scored ${score} out of ${quizQuestions.length}.`);
    if (bestScore === null || score > bestScore) {
      localStorage.setItem(quizStorageKey, String(score));
      setBestScore(score);
    }
  };

  const handleFeedbackSubmit = async (event) => {
    event.preventDefault();
    setFeedbackError('');
    setFeedbackMessage('');

    try {
      const response = await fetch(
        apiUrl('collection-feedback'),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionStorage.getItem('token')}`
          },
          body: JSON.stringify({ reportId, rating: Number(rating), comment })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setFeedbackError(data.message || 'Unable to submit feedback');
        return;
      }

      setFeedbacks((previousFeedbacks) => [
        ...previousFeedbacks,
        data.feedback
      ]);
      setReportId('');
      setRating('5');
      setComment('');
      setFeedbackMessage('Thank you for sharing your collection feedback.');
    } catch {
      setFeedbackError('Unable to connect to server. Please try again.');
    }
  };

  const storedUser = getStoredUser();
  const quizStorageKey = `eco-quiz-best-${storedUser?._id || storedUser?.email || 'user'}`;
  const [bestScore, setBestScore] = useState(() => {
    const storedScore = localStorage.getItem(quizStorageKey);
    const savedScore = Number(storedScore);
    return storedScore !== null && Number.isFinite(savedScore)
      ? savedScore
      : null;
  });

  return (
    <main className="eco-hub">
      <header className="eco-hub-heading">
        <span className="eco-hub-icon" aria-hidden="true">♻️</span>
        <h1>Your Eco Hub</h1>
        <p>Celebrate your impact, learn, and stay connected with collection updates.</p>
      </header>

      {loadError && <p className="eco-error" role="alert">{loadError}</p>}

      <section className="eco-panel" aria-labelledby="rewards-heading">
        <div className="eco-panel-heading">
          <div>
            <span className="eco-kicker">YOUR IMPACT</span>
            <h2 id="rewards-heading">Eco Points &amp; Badges</h2>
          </div>
          <div className="eco-points" aria-live="polite">
            <strong>{loading ? '—' : totalPoints}</strong>
            <span>Eco Points</span>
          </div>
        </div>
        <p className="eco-description">
          Earn {POINTS_PER_COLLECTION} points each time one of your reports is marked collected.
        </p>
        <div className="eco-badges">
          {badges.map((badge) => {
            const earned = earnedReports.length >= badge.reports;

            return (
              <article
                className={`eco-badge${earned ? ' earned' : ''}`}
                key={badge.name}
                aria-label={`${badge.name}: ${earned ? 'earned' : 'locked'}`}
              >
                <span aria-hidden="true">{badge.icon}</span>
                <strong>{badge.name}</strong>
                <small>
                  {earned
                    ? 'Earned'
                    : `${badge.reports} collected ${badge.reports === 1 ? 'report' : 'reports'} needed`}
                </small>
              </article>
            );
          })}
        </div>
      </section>

      <section className="eco-panel" aria-labelledby="quiz-heading">
        <div className="eco-panel-heading">
          <div>
            <span className="eco-kicker">LEARN &amp; PLAY</span>
            <h2 id="quiz-heading">Eco Awareness Quiz</h2>
          </div>
          {bestScore !== null && (
            <div className="eco-best-score">Best score: {bestScore}/{quizQuestions.length}</div>
          )}
        </div>

        <form className="eco-quiz" onSubmit={handleQuizSubmit}>
          {quizQuestions.map((item, questionIndex) => (
            <fieldset className="eco-question" key={item.question}>
              <legend>{questionIndex + 1}. {item.question}</legend>
              {item.options.map((option, optionIndex) => (
                <label key={option}>
                  <input
                    type="radio"
                    name={`eco-question-${questionIndex}`}
                    value={optionIndex}
                    checked={answers[questionIndex] === String(optionIndex)}
                    onChange={(event) =>
                      handleAnswerChange(questionIndex, event.target.value)
                    }
                  />
                  <span>{option}</span>
                </label>
              ))}
            </fieldset>
          ))}
          <button className="eco-button" type="submit">Check my score</button>
          {quizMessage && (
            <p className="eco-feedback-message" role="status">{quizMessage}</p>
          )}
          {quizScore !== null && (
            <p className="eco-quiz-result">
              {quizScore === quizQuestions.length
                ? 'Perfect score! You are an eco expert.'
                : 'Nice effort! Try again to improve your score.'}
            </p>
          )}
        </form>
      </section>

      <section className="eco-panel" aria-labelledby="calendar-heading">
        <div className="eco-panel-heading">
          <div>
            <span className="eco-kicker">PLAN AHEAD</span>
            <h2 id="calendar-heading">Waste Collection Calendar</h2>
          </div>
        </div>
        {loading && scheduleEntries.length === 0 ? (
          <p className="eco-empty-state">Loading collection schedules...</p>
        ) : scheduleAreas.length > 0 ? (
          <>
            <label className="eco-field-label" htmlFor="schedule-area">Choose your area</label>
            <select
              id="schedule-area"
              className="eco-input"
              value={selectedArea}
              onChange={(event) => setSelectedArea(event.target.value)}
            >
              <option value="">All areas</option>
              {scheduleAreas.map((area) => (
                <option key={area} value={area}>{area}</option>
              ))}
            </select>
            <div className="eco-schedule-list">
              {visibleSchedules.map((schedule, index) => (
                <article className="eco-schedule" key={`${schedule.area}-${schedule.day}-${index}`}>
                  <strong>{schedule.area}</strong>
                  <span>{schedule.day}</span>
                  <span>{schedule.time}</span>
                  {schedule.wasteTypes?.length > 0 && (
                    <small>{schedule.wasteTypes.join(', ')}</small>
                  )}
                </article>
              ))}
            </div>
          </>
        ) : (
          <p className="eco-empty-state">
            No collection schedules available yet.
          </p>
        )}
      </section>

      <section className="eco-panel" aria-labelledby="feedback-heading">
        <div className="eco-panel-heading">
          <div>
            <span className="eco-kicker">HELP US IMPROVE</span>
            <h2 id="feedback-heading">Collection Feedback</h2>
          </div>
        </div>
        {loading ? (
          <p className="eco-empty-state">Loading your collected reports...</p>
        ) : eligibleReports.length > 0 ? (
          <form className="eco-feedback-form" onSubmit={handleFeedbackSubmit}>
            <label className="eco-field-label" htmlFor="feedback-report">Collected report</label>
            <select
              id="feedback-report"
              className="eco-input"
              value={reportId}
              onChange={(event) => setReportId(event.target.value)}
              required
            >
              <option value="">Select a collected report</option>
              {eligibleReports.map((report) => (
                <option key={report._id} value={report._id}>
                  {report.area} — {new Date(report.date).toLocaleDateString()}
                </option>
              ))}
            </select>

            <label className="eco-field-label" htmlFor="feedback-rating">Rating</label>
            <select
              id="feedback-rating"
              className="eco-input"
              value={rating}
              onChange={(event) => setRating(event.target.value)}
            >
              <option value="5">5 — Excellent</option>
              <option value="4">4 — Good</option>
              <option value="3">3 — Okay</option>
              <option value="2">2 — Needs improvement</option>
              <option value="1">1 — Poor</option>
            </select>

            <label className="eco-field-label" htmlFor="feedback-comment">Your feedback</label>
            <textarea
              id="feedback-comment"
              className="eco-input eco-textarea"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={1000}
              placeholder="Tell us about your collection experience"
              required
            />
            <button className="eco-button" type="submit">Submit feedback</button>
          </form>
        ) : (
          <p className="eco-empty-state">
            {collectedReports.length === 0
              ? 'Feedback becomes available after one of your reports is marked collected.'
              : 'You have already shared feedback for each of your collected reports.'}
          </p>
        )}
        {feedbackError && <p className="eco-error" role="alert">{feedbackError}</p>}
        {feedbackMessage && (
          <p className="eco-feedback-message" role="status">{feedbackMessage}</p>
        )}
      </section>
    </main>
  );
}

export default EcoHub;
