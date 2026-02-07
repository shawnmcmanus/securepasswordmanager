import { Link, useNavigate } from "react-router-dom";
import "../styles/MainLayout.css";
import { logout } from "../store/auth";
import { useAuth } from "../context/AuthContext";
import NavBar from "../components/NavBar"

function MainLayout({ children }) {


  return (
    <div className="main-layout">
      {/* Header */}
      <header className="header">
        <div className="logo">
          <div className="logo-icon">🔒</div>
          <Link className="logo-text" to="/">Secure Vault</Link>
        </div>

        <NavBar/>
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
