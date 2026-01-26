import RegisterForm from '../components/RegisterForm'
import "../styles/RegisterPage.css";
import { Link } from 'react-router-dom';

function RegisterPage() {
  return (
    <div className="register-page">
      <div className="card register-card">
        <div className="register-header">
          <div className="register-icon">✨</div>
          <h2>Create Account</h2>
          <p>Join Secure Vault to protect your passwords</p>
        </div>

        <RegisterForm />

        <div className="register-footer">
          <p className="signin-text">
            Already have an account?{' '}
            <Link to="/login" className="signin-link">
              Sign in
            </Link>
          </p>
          <p className="terms-text">
            Your master password encrypts all your data locally.
            We never store or transmit your unencrypted passwords.
          </p>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;