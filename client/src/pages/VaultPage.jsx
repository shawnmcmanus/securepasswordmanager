import "../styles/HomePage.css";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function VaultPage() {
  const { user, isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="home">
      <section className="card hero">
        <h2>Welcome {user?.name}</h2>
        <p className="hero-text">
          This is your homepage.
        </p>
      </section>
    </div>
  );
}

export default VaultPage;
