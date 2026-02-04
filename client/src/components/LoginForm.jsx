import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getApiUrl } from "../utils/api";
import styles from "../styles/LoginForm.module.css";

function LoginForm() {
  const { setAuth } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [userId, setUserId] = useState(null);
  const [verifyMfa, setVerifyMfa] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const API_BASE_URL = getApiUrl();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (!verifyMfa) {
        const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.detail || "Incorrect email or password");
          return;
        }

        if (data.verify_mfa) {
          setUserId(data.user_id);
          setVerifyMfa(true);
          setPassword("");
          return;
        }

        const accessToken = data.access_token;
        const meRes = await fetch(`${API_BASE_URL}/api/auth/me`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          credentials: "include",
        });

        const meUser = await meRes.json();
        setAuth(meUser, accessToken);
        navigate("/vault");
      } else {
        // MFA verification
        const res = await fetch(`${API_BASE_URL}/api/auth/login/mfa`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ user_id: userId, otp }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.detail || "Invalid OTP");
          setOtp("");
          return;
        }

        setVerifyMfa(false);
        setOtp("");
        navigate("/vault");
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.loginForm}>
      {!verifyMfa && (
        <>
          <div className={styles.formGroup}>
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </div>

          <div className={styles.formGroup}>
            <label>Password</label>
            <div className={styles.passwordInputWrapper}>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
              />
              <button
                type="button"
                className={styles.togglePassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>
        </>
      )}

      {verifyMfa && (
        <div className={styles.formGroup}>
          <label>Enter 6-Digit Code</label>
          <input
            type="text"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="123456"
            required
          />
        </div>
      )}

      {error && <p style={{ color: "red", textAlign: "center" }}>{error}</p>}

      <button
        type="submit"
        className={`${styles.submitButton} ${loading ? styles.loading : ""}`}
        disabled={loading}
      >
        {loading
          ? verifyMfa
            ? "Verifying..."
            : "Signing in..."
          : verifyMfa
            ? "Verify"
            : "Sign In"}
      </button>
    </form>
  );
}

export default LoginForm;
