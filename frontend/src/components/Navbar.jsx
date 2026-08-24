import { useLocation, useNavigate, Link } from 'react-router-dom';

/**
 * Navbar — appears on all pages.
 * - Landing page: transparent bg, "Get Started" CTA
 * - Dashboard/Detail: solid bg, "Upload" button that navigates to dashboard with modal-open state
 */
export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const isLanding = location.pathname === '/';

  const handleUploadClick = () => {
    if (location.pathname === '/dashboard') {
      // Already on dashboard — trigger via custom event so Dashboard can react
      window.dispatchEvent(new CustomEvent('echonotes:open-upload'));
    } else {
      // Navigate to dashboard with state to open modal
      navigate('/dashboard', { state: { openUpload: true } });
    }
  };

  return (
    <nav className={`navbar ${isLanding ? '' : 'navbar-solid'}`}>
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand" id="navbar-brand">
          ⚡ EchoNotes
        </Link>

        <div>
          {isLanding ? (
            <Link to="/dashboard" className="btn btn-primary btn-sm" id="nav-get-started">
              Get Started
            </Link>
          ) : (
            <button
              className="btn btn-primary btn-sm"
              onClick={handleUploadClick}
              id="nav-upload-btn"
            >
              ✦ Upload
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
