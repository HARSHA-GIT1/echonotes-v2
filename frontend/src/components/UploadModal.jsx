import { useState, useRef, useEffect, useCallback } from 'react';
import { uploadMeeting } from '../api';

/**
 * Upload modal with drag-and-drop, explicit status messages during the
 * long processing wait, and double-submit prevention.
 *
 * Status phases:
 *  - idle: shows dropzone
 *  - uploading: file sent, server processing (transcription + summarization)
 *  - success: brief confirmation before close
 *  - error: failure message
 */
const STATUS_MESSAGES = [
  { text: 'Uploading audio file…', minMs: 2000 },
  { text: 'Transcribing audio — this can take a minute…', minMs: 15000 },
  { text: 'Still transcribing — hang tight…', minMs: 30000 },
  { text: 'Generating summary and extracting key decisions…', minMs: 20000 },
  { text: 'Almost done — wrapping up the summary…', minMs: 0 },
];

export default function UploadModal({ isOpen, onClose, onUploadComplete }) {
  const [phase, setPhase] = useState('idle'); // idle | uploading | success | error
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);
  const fileInputRef = useRef(null);
  const statusTimerRef = useRef(null);

  // Advance status messages on a timer during upload
  useEffect(() => {
    if (phase !== 'uploading') {
      setStatusIndex(0);
      if (statusTimerRef.current) {
        clearTimeout(statusTimerRef.current);
        statusTimerRef.current = null;
      }
      return;
    }

    // Start the message progression
    const advanceStatus = (index) => {
      if (index >= STATUS_MESSAGES.length - 1) return;
      const nextDelay = STATUS_MESSAGES[index].minMs;
      statusTimerRef.current = setTimeout(() => {
        setStatusIndex(index + 1);
        advanceStatus(index + 1);
      }, nextDelay);
    };

    advanceStatus(0);

    return () => {
      if (statusTimerRef.current) {
        clearTimeout(statusTimerRef.current);
      }
    };
  }, [phase]);

  const resetForm = useCallback(() => {
    setPhase('idle');
    setFile(null);
    setTitle('');
    setErrorMsg('');
    setStatusIndex(0);
  }, []);

  const handleClose = useCallback(() => {
    if (phase === 'uploading') return; // Don't allow closing while processing
    resetForm();
    onClose();
  }, [phase, resetForm, onClose]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async () => {
    if (!file || phase === 'uploading') return;

    setPhase('uploading');
    setErrorMsg('');

    try {
      await uploadMeeting(file, title || null);
      setPhase('success');
      if (onUploadComplete) onUploadComplete();
      // Auto-close after a brief success message
      setTimeout(() => {
        resetForm();
        onClose();
      }, 1500);
    } catch (err) {
      setPhase('error');
      setErrorMsg(err.message || 'Upload failed. Please try again.');
    }
  };

  const currentStatus = STATUS_MESSAGES[statusIndex] || STATUS_MESSAGES[STATUS_MESSAGES.length - 1];

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      id="upload-modal-overlay"
    >
      <div className="modal-content" id="upload-modal">
        <div className="modal-header">
          <h2 className="modal-title">Upload Meeting Audio</h2>
          {phase !== 'uploading' && (
            <button className="modal-close" onClick={handleClose} aria-label="Close" id="upload-modal-close">
              ✕
            </button>
          )}
        </div>

        {/* ── Idle: File selection ──────────────────────────────────── */}
        {phase === 'idle' && (
          <>
            <div
              className={`dropzone ${dragActive ? 'dropzone-active' : ''}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              id="upload-dropzone"
            >
              <div className="dropzone-icon">🎙️</div>
              {file ? (
                <div>
                  <p style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: '4px' }}>
                    {file.name}
                  </p>
                  <p className="dropzone-text">
                    {(file.size / (1024 * 1024)).toFixed(1)} MB — click to change
                  </p>
                </div>
              ) : (
                <div>
                  <p className="dropzone-text">
                    <strong>Click to browse</strong> or drag and drop
                  </p>
                  <p className="dropzone-text" style={{ marginTop: '4px', fontSize: '0.75rem' }}>
                    MP3, WAV, M4A, OGG, FLAC, WEBM — up to 100MB
                  </p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.webm"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
                id="upload-file-input"
              />
            </div>

            <div className="form-group" style={{ marginTop: 'var(--space-lg)' }}>
              <label className="form-label" htmlFor="upload-title-input">
                Meeting title (optional)
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Weekly Standup — Aug 24"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                id="upload-title-input"
              />
            </div>

            <button
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={handleSubmit}
              disabled={!file}
              id="upload-submit-btn"
            >
              Upload &amp; Process
            </button>
          </>
        )}

        {/* ── Uploading: Status messages ─────────────────────────── */}
        {phase === 'uploading' && (
          <div className="upload-progress">
            <div className="upload-spinner" />
            <p className="upload-status-text">{currentStatus.text}</p>
            <p className="upload-status-hint">
              Transcribing and summarizing — this can take a few minutes.
              <br />
              Please keep this window open.
            </p>
            <div className="upload-phase-dots">
              <span className="upload-phase-dot" />
              <span className="upload-phase-dot" />
              <span className="upload-phase-dot" />
            </div>
          </div>
        )}

        {/* ── Success ────────────────────────────────────────────── */}
        {phase === 'success' && (
          <div className="upload-progress">
            <div style={{ fontSize: '3rem', marginBottom: 'var(--space-md)' }}>✅</div>
            <p className="upload-status-text">Processing complete!</p>
            <p className="upload-status-hint">Your meeting summary is ready.</p>
          </div>
        )}

        {/* ── Error ──────────────────────────────────────────────── */}
        {phase === 'error' && (
          <div>
            <div className="error-card" style={{ marginBottom: 'var(--space-lg)' }}>
              <p className="error-card-title">Upload failed</p>
              <p className="error-card-message">{errorMsg}</p>
            </div>
            <button
              className="btn btn-secondary"
              style={{ width: '100%' }}
              onClick={() => setPhase('idle')}
              id="upload-retry-btn"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
