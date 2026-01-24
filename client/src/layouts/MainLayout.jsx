import { Link } from 'react-router-dom';
import '../styles/MainLayout.css';

function MainLayout({ children }) {
  return (
    <div className="main-layout">
      {/* Header */}
      <header className="header">
        <div className="logo">
          <div className="logo-icon">🔒</div>
          <h1 className="logo-text">Secure Vault</h1>
        </div>

        <nav className="nav-links">
          <Link to="/" className="nav-link">Home</Link>
          <Link to="/login" className="nav-link">Login</Link>
          <Link to="/register" className="nav-link">Register</Link>
        </nav>
      </header>

      {/* Main Content */}
      <main className="main-content">{children}</main>

      {/* Footer */}
      <footer className="footer">
        <p>Secure Password Manager &copy; {new Date().getFullYear()}</p>
        <p className="footer-subtext">
          All encryption happens client-side. Your data remains private.
        </p>
      </footer>
    </div>
  );
}

export default MainLayout;
