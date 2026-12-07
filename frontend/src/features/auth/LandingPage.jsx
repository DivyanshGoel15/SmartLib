import { Link } from 'react-router-dom';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import './LandingPage.css';

export default function LandingPage() {
  const { isAuthenticated, role } = useAuth();
  const dashboardPath = getRoleHomePath(role);

  return (
    <div className="sl-landing">
      <header className="sl-landing-navbar">
        <Link to="/" className="sl-landing-logo">
          <span className="sl-landing-logo-text">SMARTLIB</span>
        </Link>

        <nav className="sl-landing-nav-links" aria-label="Landing navigation">
          <a href="#about">About</a>
          <a href="#features">Features</a>
        </nav>

        <div className="sl-landing-nav-buttons">
          {isAuthenticated ? (
            <Link to={dashboardPath} className="sl-landing-start-btn">
              Open Workspace
            </Link>
          ) : (
            <>
              <Link to="/login" className="sl-landing-login-btn">
                Login
              </Link>
              <Link to="/signup" className="sl-landing-start-btn">
                Get Started
              </Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="sl-hero">
          <div className="sl-hero-overlay" />

          <div className="sl-hero-content">
            <p className="sl-hero-small-text">SMART LIBRARY EXPERIENCE</p>

            <h1>
              Your Space to
              <span>Think. Study. Achieve.</span>
            </h1>

            <p className="sl-hero-description">
              A smarter university library experience designed to make studying,
              reserving and accessing resources simpler.
            </p>

            <Link
              to={isAuthenticated ? dashboardPath : '/login'}
              className="sl-hero-button"
            >
              {isAuthenticated ? 'Go to Workspace' : 'Get Started'}
              <span>→</span>
            </Link>
          </div>

          <div className="sl-scroll-indicator" aria-hidden="true">
            <span />
            Scroll to explore
          </div>
        </section>

        <section className="sl-about-section" id="about">
          <div className="sl-section-number">01 / ABOUT</div>

          <div className="sl-about-content">
            <div className="sl-about-heading">
              <p className="sl-landing-eyebrow">THE IDEA BEHIND SMARTLIB</p>
              <h2>
                More than a library.
                <span>A smarter way to study.</span>
              </h2>
            </div>

            <div className="sl-about-text">
              <p>
                SmartLib brings the university library experience into one
                intelligent platform.
              </p>
              <p>
                From finding the right study space to managing reservations and
                resources, SmartLib is designed around the way students actually
                study.
              </p>
            </div>
          </div>
        </section>

        <section className="sl-features-section" id="features">
          <div className="sl-features-header">
            <div>
              <p className="sl-landing-eyebrow">THE SMARTLIB EXPERIENCE</p>
              <h2>
                Built around <span>your needs.</span>
              </h2>
            </div>

            <p className="sl-features-intro">
              Everything you need for a more organised, focused and intelligent
              library experience.
            </p>
          </div>

          <div className="sl-feature-card">
            <div className="sl-feature-number">01</div>
            <div className="sl-feature-content">
              <p className="sl-feature-label">DISCOVER</p>
              <h3>Find Your Space</h3>
              <p>
                Discover study spaces designed around your academic needs,
                whether you&apos;re looking for quiet focus or collaborative
                study.
              </p>
            </div>
          </div>

          <div className="sl-feature-card">
            <div className="sl-feature-number">02</div>
            <div className="sl-feature-content">
              <p className="sl-feature-label">RESERVE</p>
              <h3>Reserve Smarter</h3>
              <p>
                Reserve seats, rooms and library resources without unnecessary
                queues or confusion.
              </p>
            </div>
          </div>

          <div className="sl-feature-card">
            <div className="sl-feature-number">03</div>
            <div className="sl-feature-content">
              <p className="sl-feature-label">PRIORITISE</p>
              <h3>Priority When It Matters</h3>
              <p>
                SmartLib considers academic urgency during examination periods
                to create a smarter reservation experience.
              </p>
            </div>
          </div>
        </section>

        <section className="sl-cta-section">
          <div className="sl-cta-content">
            <p className="sl-landing-eyebrow">READY WHEN YOU ARE</p>
            <h2>
              Make your next
              <span>study session smarter.</span>
            </h2>
            <p>Your library. Your space. Your way.</p>
            <Link
              to={isAuthenticated ? dashboardPath : '/signup'}
              className="sl-cta-button"
            >
              {isAuthenticated ? 'Open Workspace' : 'Get Started'}
              <span>→</span>
            </Link>
          </div>
        </section>
      </main>

      <footer className="sl-landing-footer">
        <div className="sl-landing-footer-main">
          <div className="sl-landing-footer-brand">
            <div className="sl-landing-logo">
              <span className="sl-landing-logo-text">SMARTLIB</span>
            </div>
            <p>A smarter university library experience.</p>
          </div>

          <div className="sl-landing-footer-links">
            <a href="#about">About</a>
            <a href="#features">Features</a>
            <Link to="/login">Login</Link>
            <Link to="/signup">Get Started</Link>
          </div>
        </div>

        <div className="sl-landing-footer-bottom">
          <p>© 2026 SmartLib. All rights reserved.</p>
          <p>Built for smarter learning.</p>
        </div>
      </footer>
    </div>
  );
}
