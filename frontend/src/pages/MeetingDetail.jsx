import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getMeeting } from '../api';

/**
 * Meeting detail page — shows transcript, summary, key decisions,
 * action items. Transcript expand/collapse only when > 500 chars.
 */
export default function MeetingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [transcriptExpanded, setTranscriptExpanded] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        setError(null);
        const data = await getMeeting(id);
        setMeeting(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const getPriorityClass = (priority) => {
    const p = (priority || '').toLowerCase();
    if (p === 'high') return 'priority-high';
    if (p === 'low') return 'priority-low';
    return 'priority-medium';
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <div style={{ marginBottom: 'var(--space-2xl)' }}>
            <div className="skeleton skeleton-line" style={{ width: '50%', height: '32px', marginBottom: '12px' }} />
            <div className="skeleton skeleton-line" style={{ width: '30%', height: '16px' }} />
          </div>
          <div className="skeleton skeleton-block" style={{ marginBottom: 'var(--space-xl)' }} />
          <div className="skeleton skeleton-block" />
        </div>
      </div>
    );
  }

  // Error / not found
  if (error) {
    return (
      <div className="page">
        <div className="container">
          <div className="error-card" style={{ maxWidth: '500px', margin: '0 auto', textAlign: 'center' }}>
            <p className="error-card-title">⚠️ {error}</p>
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/dashboard')}
              style={{ marginTop: 'var(--space-md)' }}
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hasLongTranscript = meeting.transcript && meeting.transcript.length > 500;

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: '900px' }}>
        {/* Back button */}
        <button
          className="btn btn-ghost"
          onClick={() => navigate('/dashboard')}
          style={{ marginBottom: 'var(--space-lg)' }}
          id="back-to-dashboard"
        >
          ← Back to Dashboard
        </button>

        {/* Header */}
        <div className="detail-header">
          <h1 className="detail-title" id="meeting-detail-title">
            {meeting.title || meeting.fileName}
          </h1>
          <div className="detail-meta">
            <span className={`status-badge status-${meeting.status.toLowerCase()}`}>
              {meeting.status}
            </span>
            {meeting.title && <span>{meeting.fileName}</span>}
            <span>{formatDate(meeting.createdAt)}</span>
          </div>
        </div>

        {/* Failed state */}
        {meeting.status === 'FAILED' && meeting.errorMessage && (
          <div className="error-card detail-section" id="meeting-error">
            <p className="error-card-title">Processing Failed</p>
            <p className="error-card-message">{meeting.errorMessage}</p>
          </div>
        )}

        {/* Summary */}
        {meeting.summary && (
          <div className="detail-section glass-card" style={{ padding: 'var(--space-xl)' }} id="meeting-summary">
            <h2 className="detail-section-title">📝 Summary</h2>
            <div className="detail-section-content">{meeting.summary}</div>
          </div>
        )}

        {/* Key Decisions */}
        {meeting.keyDecisions && meeting.keyDecisions.length > 0 && (
          <div className="detail-section glass-card" style={{ padding: 'var(--space-xl)' }} id="meeting-decisions">
            <h2 className="detail-section-title">🎯 Key Decisions</h2>
            <ul className="decision-list">
              {meeting.keyDecisions.map((decision, i) => (
                <li key={i}>{decision}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Action Items */}
        {meeting.actionItems && meeting.actionItems.length > 0 && (
          <div className="detail-section glass-card" style={{ padding: 'var(--space-xl)' }} id="meeting-actions">
            <h2 className="detail-section-title">✅ Action Items</h2>
            <table className="action-items-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Owner</th>
                  <th>Priority</th>
                </tr>
              </thead>
              <tbody>
                {meeting.actionItems.map((item, i) => (
                  <tr key={i}>
                    <td>{typeof item === 'string' ? item : item.task}</td>
                    <td>{typeof item === 'string' ? '—' : (item.owner || 'Unassigned')}</td>
                    <td className={typeof item === 'string' ? '' : getPriorityClass(item.priority)}>
                      {typeof item === 'string' ? '—' : (item.priority || 'Medium')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Transcript */}
        {meeting.transcript && (
          <div className="detail-section glass-card" style={{ padding: 'var(--space-xl)' }} id="meeting-transcript">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-md)' }}>
              <h2 className="detail-section-title" style={{ marginBottom: 0 }}>🎤 Transcript</h2>
              {hasLongTranscript && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setTranscriptExpanded(!transcriptExpanded)}
                  id="transcript-toggle"
                >
                  {transcriptExpanded ? 'Collapse ↑' : 'Expand ↓'}
                </button>
              )}
            </div>
            <div
              className={`detail-section-content ${
                hasLongTranscript && !transcriptExpanded ? 'transcript-collapsed' : ''
              }`}
            >
              {meeting.transcript}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
