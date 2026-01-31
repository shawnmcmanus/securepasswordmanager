import LoginForm from '../components/LoginForm';
import '../styles/LoginPage.css';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from "../context/AuthContext";

function LoginPage() {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return <div>Loading...</div>;
  }

  if (isAuthenticated) {
    return <Navigate to="/vault" />;
  }
  return (
    <div className="login-page">
      <div className="card login-card">
        <div className="login-header">
          <div className="login-icon">🔒</div>
          <h2>Sign In</h2>
          <p>Access your encrypted password vault</p>
        </div>

        <LoginForm />

        <div className="login-footer">
          <p className="signup-text">
            Don't have an account?{' '}
            <Link to="/register" className="signup-link">
              Create one
            </Link>
          </p>
          <p className="terms-text">
            By signing in, you agree to our Terms of Service and Privacy Policy.
            Your data is encrypted client-side and remains private.
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
