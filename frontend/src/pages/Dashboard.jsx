import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getMeetings, deleteMeeting } from '../api';
import UploadModal from '../components/UploadModal';

/**
 * Dashboard — list of meetings with upload trigger.
 * Reads location.state.openUpload to auto-open the upload modal
 * when navigated from the navbar on other pages.
 */
export default function Dashboard() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const fetchMeetings = useCallback(async () => {
    try {
      setError(null);
      const data = await getMeetings();
      setMeetings(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  // Open upload modal if navigated with state
  useEffect(() => {
    if (location.state?.openUpload) {
      setShowUpload(true);
      // Clear the state so it doesn't re-trigger on back nav
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, navigate, location.pathname]);

  // Listen for custom event from Navbar when already on /dashboard
  useEffect(() => {
    const handler = () => setShowUpload(true);
    window.addEventListener('echonotes:open-upload', handler);
    return () => window.removeEventListener('echonotes:open-upload', handler);
  }, []);

  const handleDelete = async (e, meetingId) => {
    e.preventDefault(); // Don't navigate to meeting
    e.stopPropagation();
    if (!window.confirm('Delete this meeting? This cannot be undone.')) return;

    try {
      await deleteMeeting(meetingId);
      setMeetings((prev) => prev.filter((m) => m.id !== meetingId));
    } catch (err) {
      alert(err.message);
    }
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">Meetings</h1>
          <button
            className="btn btn-primary"
            onClick={() => setShowUpload(true)}
            id="dashboard-upload-btn"
          >
            ✦ Upload Meeting
          </button>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="meetings-list">
            {[1, 2, 3].map((i) => (
              <div className="glass-card" key={i} style={{ padding: 'var(--space-lg) var(--space-xl)' }}>
                <div className="skeleton skeleton-line" style={{ width: '40%' }} />
                <div className="skeleton skeleton-line" style={{ width: '25%', height: '12px' }} />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="error-card">
            <p className="error-card-title">Failed to load meetings</p>
            <p className="error-card-message">{error}</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && meetings.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">🎙️</div>
            <h2 className="empty-state-title">No meetings yet</h2>
            <p className="empty-state-text">
              Upload your first meeting recording to get started with
              AI-powered transcription and summarization.
            </p>
            <button
              className="btn btn-primary"
              onClick={() => setShowUpload(true)}
              id="empty-state-upload-btn"
            >
              Upload Your First Meeting
            </button>
          </div>
        )}

        {/* Meeting list */}
        {!loading && !error && meetings.length > 0 && (
          <div className="meetings-list">
            {meetings.map((meeting) => (
              <Link
                to={`/meetings/${meeting.id}`}
                key={meeting.id}
                className="glass-card glass-card-interactive meeting-card"
                id={`meeting-card-${meeting.id}`}
                style={{ textDecoration: 'none' }}
              >
                <div className="meeting-card-info">
                  <p className="meeting-card-title">
                    {meeting.title || meeting.fileName}
                  </p>
                  {meeting.title && (
                    <p className="meeting-card-filename">{meeting.fileName}</p>
                  )}
                </div>

                <div className="meeting-card-meta">
                  <span className={`status-badge status-${meeting.status.toLowerCase()}`}>
                    {meeting.status}
                  </span>
                  <span className="meeting-card-date">
                    {formatDate(meeting.createdAt)}
                  </span>
                  <button
                    className="btn btn-danger btn-sm meeting-card-delete"
                    onClick={(e) => handleDelete(e, meeting.id)}
                    id={`delete-meeting-${meeting.id}`}
                  >
                    Delete
                  </button>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Upload modal */}
      <UploadModal
        isOpen={showUpload}
        onClose={() => setShowUpload(false)}
        onUploadComplete={fetchMeetings}
      />
    </div>
  );
}
