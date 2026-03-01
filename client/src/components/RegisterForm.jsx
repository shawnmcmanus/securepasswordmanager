import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getApiUrl } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { generateSalt, deriveKeys, KDF_DEFAULTS } from "../utils/kdf";
import styles from "../styles/RegisterForm.module.css";
import QRCode from "react-qr-code";

function RegisterForm() {
  const { setAuth } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verifyMfa, setVerifyMfa] = useState(false);
  const [user, setUser] = useState(null);
  const [userId, setUserId] = useState(null);
  const [uri, setUri] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const API_BASE_URL = getApiUrl();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setLoading(true);

    try {
      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match");
        return;
      }

      if (password.length < 8) {
        setErrorMessage("Password must be at least 8 characters long");
        return;
      }

      // Step 1: generate a random salt client-side
      const passwordSalt = generateSalt();

      // Step 2: derive auth_key and encrypt_key from master password + salt
      // encrypt_key is kept in memory for vault operations — never sent to server
      const { authKey } = await deriveKeys(password, passwordSalt);

      // Step 3: register with auth_key + salt + KDF params — raw password never sent
      const res = await fetch(`${API_BASE_URL}/api/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
          name,
          email,
          auth_key: authKey,
          password_salt: passwordSalt,
          kdf_algorithm: KDF_DEFAULTS.algorithm,
          kdf_iterations: KDF_DEFAULTS.iterations,
          kdf_memory: KDF_DEFAULTS.memory,
          kdf_parallelism: KDF_DEFAULTS.parallelism,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.detail || "Registration failed");
        return;
      }

      setUser({
        id: data.user_id,
        name: data.name,
        email: data.email,
      });
      setUserId(data.user_id);
      setAuth(
        { id: data.user_id, name: data.name, email: data.email },
        data.access_token,
      );

      // get_uri call
      const uriRes = await fetch(
        `${API_BASE_URL}/api/mfa?user_id=${data.user_id}`,
      );
      const uriData = await uriRes.json();
      if (!uriRes.ok) {
        setErrorMessage(uriData.detail || "Failed to get URI");
        return;
      }

      setUri(uriData.uri);
      setVerifyMfa(true);
    } catch (err) {
      setErrorMessage(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  // verify otp call
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setLoading(true);

    try {
      const otpRes = await fetch(`${API_BASE_URL}/api/mfa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, otp }),
      });

      const otpData = await otpRes.json();
      if (!otpRes.ok) {
        setErrorMessage(otpData.detail || "Invalid OTP");
        return;
      }

      setAuth(user, otpData.access_token);
      setVerifyMfa(false);
      setOtp("");
      navigate("/vault");
    } catch (err) {
      setErrorMessage(err.message || "An error occurred");
      setOtp("");
    } finally {
      setLoading(false);
    }
  };

  const calculatePasswordStrength = (pass) => {
    if (!pass) return 0;
    let score = 0;
    if (pass.length >= 8) score += 1;
    if (pass.length >= 12) score += 1;
    if (pass.length >= 16) score += 1;
    if (pass.length >= 20) score += 1;

    const hasLower = /[a-z]/.test(pass);
    const hasUpper = /[A-Z]/.test(pass);
    const hasDigit = /[0-9]/.test(pass);
    const hasSpecial = /[^a-zA-Z0-9]/.test(pass);

    if (hasLower && hasUpper) score += 2;
    else if (hasLower || hasUpper) score += 1;

    if (hasDigit) score += 1;
    if (hasSpecial) score += 2;
    if (hasLower && hasUpper && hasDigit && hasSpecial) score += 2;

    return Math.min(score, 10);
  };

  const passwordStrength = calculatePasswordStrength(password);
  const getStrengthColor = () => {
    if (passwordStrength < 3) return "#dc3545";
    if (passwordStrength < 5) return "#ffc107";
    if (passwordStrength < 7) return "#87ff07ff";
    return "#03771eff";
  };
  const getStrengthText = () => {
    if (passwordStrength < 3) return "Weak";
    if (passwordStrength < 5) return "Fair";
    if (passwordStrength < 7) return "Good";
    return "Strong";
  };

  return (
    <form
      onSubmit={verifyMfa ? handleVerifyOtp : handleRegister}
      className={styles.registerForm}
    >
      {errorMessage && <p className={styles.errorMessage}>{errorMessage}</p>}

      {!verifyMfa && (
        <>
          <div className={styles.formGroup}>
            <label>Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Jane Doe"
            />
          </div>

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
                placeholder="Create a strong password"
              />
              <button
                type="button"
                className={styles.togglePassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {password && (
              <div className={styles.passwordStrength}>
                <div className={styles.strengthLabels}>
                  <span>Strength:</span>
                  <span style={{ color: getStrengthColor() }}>
                    {getStrengthText()}
                  </span>
                </div>
                <div className={styles.strengthBar}>
                  <div
                    className={styles.strengthFill}
                    style={{
                      width: `${(passwordStrength / 10) * 100}%`,
                      backgroundColor: getStrengthColor(),
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className={styles.formGroup}>
            <label>Confirm Password</label>
            <input
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="Re-enter your password"
            />
          </div>
        </>
      )}

      {verifyMfa && (
        <div className={styles.formGroup}>
          <label style={{ textAlign: "left" }}>
            Scan the QR code using Google Authenticator
          </label>
          {uri && (
            <QRCode
              value={uri}
              size={200}
              style={{ height: "auto", maxWidth: "100%", width: "100%" }}
              viewBox={`0 0 200 200`}
            />
          )}
          <label style={{ textAlign: "left", paddingTop: "2px" }}>
            Enter 6-digit code
          </label>
          <input
            type="text"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="123456"
            required
          />
        </div>
      )}

      <button
        type="submit"
        className={`${styles.submitButton} ${loading ? styles.loading : ""}`}
        disabled={loading}
      >
        {loading
          ? verifyMfa
            ? "Verifying..."
            : "Creating Account..."
          : verifyMfa
            ? "Verify"
            : "Create Account"}
      </button>
    </form>
  );
}

export default RegisterForm;
