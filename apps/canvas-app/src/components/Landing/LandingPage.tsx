import { useAuth } from '../../auth/AuthProvider.tsx';

export function LandingPage(): React.JSX.Element {
  const { login } = useAuth();

  return (
    <div className="landing-container">
      {/* Background with decorative elements */}
      <div className="landing-bg-glow blob-1"></div>
      <div className="landing-bg-glow blob-2"></div>
      
      <header className="landing-header">
        <div className="landing-logo">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="url(#paint0_linear)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 17L12 22L22 17" stroke="url(#paint1_linear)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 12L12 17L22 12" stroke="url(#paint2_linear)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <defs>
              <linearGradient id="paint0_linear" x1="2" y1="2" x2="22" y2="12" gradientUnits="userSpaceOnUse">
                <stop stopColor="#818cf8"/>
                <stop offset="1" stopColor="#c084fc"/>
              </linearGradient>
              <linearGradient id="paint1_linear" x1="2" y1="17" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#818cf8"/>
                <stop offset="1" stopColor="#c084fc"/>
              </linearGradient>
              <linearGradient id="paint2_linear" x1="2" y1="12" x2="22" y2="17" gradientUnits="userSpaceOnUse">
                <stop stopColor="#818cf8"/>
                <stop offset="1" stopColor="#c084fc"/>
              </linearGradient>
            </defs>
          </svg>
          <span style={{ fontWeight: 700, fontSize: '1.25rem', letterSpacing: '-0.02em', background: 'linear-gradient(90deg, #fff, #a1a1aa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            CanvasFlow
          </span>
        </div>
        <button onClick={login} className="btn-secondary">Log In</button>
      </header>

      <main className="landing-main">
        <section className="hero-section">
          <div className="badge">✨ Next-Generation Visual Workflows</div>
          <h1 className="hero-title">
            Design Your Logic,<br/>
            <span className="text-gradient">Without the Code.</span>
          </h1>
          <p className="hero-subtitle">
            CanvasFlow is a high-performance node-based workflow visualizer. Drag, drop, and connect triggers and actions in a beautiful infinite canvas to automate your business processes instantly.
          </p>
          <div className="hero-actions">
            <button onClick={login} className="btn-primary" style={{ padding: '0.875rem 2rem', fontSize: '1.1rem' }}>
              Start Building Now
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: '8px' }}><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </button>
          </div>
        </section>

        <section className="features-grid">
          <div className="feature-card glass-panel">
            <div className="feature-icon">⚡️</div>
            <h3>Infinite Canvas</h3>
            <p>A silky smooth 60fps pan and zoom experience powered by DOM compositing. Never run out of space to build your workflows.</p>
          </div>
          <div className="feature-card glass-panel">
            <div className="feature-icon">🔌</div>
            <h3>Instant Integrations</h3>
            <p>Connect APIs, webhooks, and third-party tools seamlessly. Just drag an action node and configure your data transformation.</p>
          </div>
          <div className="feature-card glass-panel">
            <div className="feature-icon">🔐</div>
            <h3>Enterprise Ready</h3>
            <p>Secure by default. Powered by robust SSO authentication ensuring your sensitive workflows remain strictly confidential.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
