import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { logout } from "../store/auth";


function NavBar() {
    const navigate = useNavigate();
    const { clearAuth, isAuthenticated, loading } = useAuth();

    const handleLogout = async () => {
        await logout();
        clearAuth();
        navigate("/login");
    };

    if (loading) {
        return null;
    }

    return (
        <nav className="nav-links">
            <Link to="/faq" className="nav-link">
                FAQ
            </Link>
            {isAuthenticated ? (
                <>
                    <Link to="/vault" className="nav-link">
                        Vault
                    </Link>
                    <button onClick={handleLogout}>Log Out</button>
                </>
            ) : (
                <Link to="/login" className="nav-link">
                    Login
                </Link>
            )}
        </nav>
    );
}
export default NavBar;
