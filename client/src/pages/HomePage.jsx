import "../styles/HomePage.css";
import { Link } from 'react-router-dom';

function HomePage() {
  return (
    <div className="home">
      <section className="card hero">
        <h2>Welcome to Secure Vault</h2>
        <p className="hero-text">
          A secure, encrypted password manager that keeps your passwords safe.
          All encryption happens in your browser — we never see your master
          password or unencrypted data.
        </p>

        <div className="feature-grid">
          <div className="feature feature-primary">
            <h3>End-to-End Encryption</h3>
            <p>
              Your passwords are encrypted on your device before being sent to
              our servers.
            </p>
          </div>

          <div className="feature feature-success">
            <h3>Cross-Platform</h3>
            <p>
              Access your passwords from any device with a web browser.
            </p>
          </div>

          <div className="feature feature-warning">
            <h3>Fast & Simple</h3>
            <p>
              Easy to use interface with quick access to your most used passwords.
            </p>
          </div>
        </div>
      </section>

      <section className="card">
        <h3>Getting Started</h3>
        <ol className="steps">
          <li>Create an account with your email</li>
          <li>Choose a strong master password</li>
          <li>Start adding your passwords to the encrypted vault</li>
          <li>Access your passwords from any device</li>
        </ol>

        <div className="cta">
          <Link to="/register" className="cta-button">
            Get Started For Free
          </Link>
        </div>
      </section>
    </div>
  );
}

export default HomePage;