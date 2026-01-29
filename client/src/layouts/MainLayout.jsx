import { Link, useNavigate } from "react-router-dom";
import "../styles/MainLayout.css";
import { logout } from "../store/auth";

function MainLayout({ children }) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    const success = await logout();
    if (success) {
      navigate("/login");
    }
  };

  return (
    <div className="main-layout">
      {/* Header */}
      <header className="header">
        <div className="logo">
          <div className="logo-icon">🔒</div>
          <h1 className="logo-text">Secure Vault</h1>
        </div>

        <nav className="nav-links">
          <Link to="/" className="nav-link">
            Home
          </Link>
          <Link to="/login" className="nav-link">
            Login
          </Link>
          <Link to="/register" className="nav-link">
            Register
          </Link>
          <button onClick={handleLogout}>Log Out</button>
        </nav>
      </header>

      {/* Main Content */}
      <main className="main-content">{children}</main>

      {/* Footer */}
      <footer className="footer">
        <p>Secure Password Manager &copy; {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}

export default MainLayout;
