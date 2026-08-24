import { Link } from 'react-router-dom';

/**
 * Landing page — marketing page with hero, features, how-it-works, and footer.
 */
export default function Landing() {
  return (
    <div>
      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <section className="landing-hero" id="hero-section">
        {/* Floating background orbs */}
        <div className="hero-orb hero-orb-1" />
        <div className="hero-orb hero-orb-2" />
        <div className="hero-orb hero-orb-3" />

        <div className="hero-content">
          <div className="hero-badge">✦ AI-Powered Meeting Intelligence</div>

          <h1 className="hero-title">
            Turn Meeting Recordings into
            <br />
            <span className="gradient-text">Actionable Insights</span>
          </h1>

          <p className="hero-subtitle">
            Upload your meeting audio and get automatic transcripts, concise summaries,
            key decisions, and action items — all powered by state-of-the-art AI.
          </p>

          <div className="hero-cta">
            <Link to="/dashboard" className="btn btn-primary btn-lg" id="hero-cta-btn">
              Open Dashboard →
            </Link>
          </div>
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────────────────── */}
      <section className="features-section" id="features-section">
        <div className="container">
          <h2 className="features-section-title">
            Everything You Need to <span className="gradient-text">Never Miss a Detail</span>
          </h2>

          <div className="features-grid">
            <div className="glass-card glass-card-interactive feature-card">
              <div className="feature-icon">🎤</div>
              <h3 className="feature-title">Automatic Transcription</h3>
              <p className="feature-description">
                Powered by Whisper large-v3 on Groq's ultra-fast inference engine.
                Upload audio in any major format and get accurate text in seconds.
              </p>
            </div>

            <div className="glass-card glass-card-interactive feature-card">
              <div className="feature-icon">📝</div>
              <h3 className="feature-title">AI-Generated Summaries</h3>
              <p className="feature-description">
                Get concise, well-structured meeting summaries that capture
                what matters — no more re-listening to hour-long recordings.
              </p>
            </div>

            <div className="glass-card glass-card-interactive feature-card">
              <div className="feature-icon">🎯</div>
              <h3 className="feature-title">Key Decisions Extracted</h3>
              <p className="feature-description">
                Critical decisions are automatically pulled from the conversation
                and listed clearly so nothing falls through the cracks.
              </p>
            </div>

            <div className="glass-card glass-card-interactive feature-card">
              <div className="feature-icon">✅</div>
              <h3 className="feature-title">Action Items with Owners</h3>
              <p className="feature-description">
                Action items are identified with assigned owners and priority levels,
                making follow-up effortless and accountable.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── How It Works ──────────────────────────────────────────────── */}
      <section className="how-section" id="how-section">
        <div className="container">
          <h2 className="how-section-title">
            How It <span className="gradient-text">Works</span>
          </h2>

          <div className="how-steps">
            <div className="how-step">
              <div className="how-step-number">1</div>
              <h3 className="how-step-title">Upload</h3>
              <p className="how-step-text">
                Drop your meeting recording into EchoNotes.
                We support MP3, WAV, M4A, OGG, FLAC, and more.
              </p>
              <span className="how-step-connector">→</span>
            </div>

            <div className="how-step">
              <div className="how-step-number">2</div>
              <h3 className="how-step-title">Process</h3>
              <p className="how-step-text">
                Our AI transcribes the audio and generates a structured
                summary with decisions and action items.
              </p>
              <span className="how-step-connector">→</span>
            </div>

            <div className="how-step">
              <div className="how-step-number">3</div>
              <h3 className="how-step-title">Review</h3>
              <p className="how-step-text">
                Browse your meeting dashboard, dive into details,
                and share insights with your team.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <footer className="landing-footer" id="landing-footer">
        <div className="container landing-footer-content">
          <p className="landing-footer-copy">
            © {new Date().getFullYear()} EchoNotes — AI Meeting Summarizer
          </p>
          <Link to="/dashboard" className="btn btn-ghost btn-sm">
            Open Dashboard →
          </Link>
        </div>
      </footer>
    </div>
  );
}
