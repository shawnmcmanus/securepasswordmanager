import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getApiUrl } from "../utils/api";
import styles from "../styles/LoginForm.module.css";
import { argon2id } from "hash-wasm";
import { encode, decode } from "base64-arraybuffer";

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
        // fetch parameters
        const paramRes = await fetch(
          `${API_BASE_URL}/api/auth/search?email=${encodeURIComponent(email)}`,
        );

        if (!paramRes.ok) {
          const err = await paramRes.json();
          setError(err.detail || "User not found");
          return;
        }

        const paramData = await paramRes.json();
        // console.log(paramData);

        // creates masterKey
        const masterKey = await argon2id({
          password: new TextEncoder().encode(password),
          salt: new Uint8Array(decode(paramData.password_salt)),
          parallelism: paramData.kdf_parallelism,
          iterations: paramData.kdf_iterations,
          memorySize: paramData.kdf_memory,
          hashLength: 64,
          outputType: "binary",
        });

        // console.log(masterKey);

        // split two keys
        const encryptionKey = masterKey.subarray(0, 32);
        const authKey = masterKey.subarray(32, 64);

        // console.log(encryptionKey);
        // console.log(authKey);

        // create password-verifier
        const hashBuffer = await crypto.subtle.digest("SHA-256", authKey);
        const passwordVerifier = encode(hashBuffer);

        // console.log("verifier:", passwordVerifier);

        // login user sending email and hashed pw
        const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email, passwordVerifier }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.detail || "Incorrect email or password");
          return;
        }

        setUserId(data.user_id);
        setVerifyMfa(true);
        setPassword("");
        return;
      }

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

      const accessToken = data.access_token;

      const meRes = await fetch(`${API_BASE_URL}/api/auth/me`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        credentials: "include",
      });

      if (!meRes.ok) {
        setError("No user found.");
        return;
      }

      const meUser = await meRes.json();

      setAuth(meUser, accessToken);
      setVerifyMfa(false);
      setOtp("");
      navigate("/vault");
    } catch (err) {
      setError(err.detail);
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
