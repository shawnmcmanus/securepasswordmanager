import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApiUrl } from '../utils/api';
import styles from '../styles/RegisterForm.module.css';

function RegisterForm() {
  const apiBaseUrl = getApiUrl();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${apiBaseUrl}/api/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      if (!response.ok) {
        let detail = "Something went wrong. Please try again.";
        if (
          response.headers.get("content-type")?.includes("application/json")
        ) {
          const payload = await response.json();
          if (payload?.detail) {
            detail = payload.detail;
          }
        }
        if (response.status === 409) {
          detail =
            "That email is already registered. Please login or use a different email";
        }
        throw new Error(detail);
      }

      await response.json();
      navigate("/vault");
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const calculatePasswordStrength = (pass) => {
    if (!pass || pass.length === 0) return 0;
    let score = 0;

    // Length scoring
    if (pass.length >= 8) score += 1;
    if (pass.length >= 12) score += 1;
    if (pass.length >= 16) score += 1;
    if (pass.length >= 20) score += 1;

    // Char variety
    const hasLower = /[a-z]/.test(pass);
    const hasUpper = /[A-Z]/.test(pass);
    const hasDigit = /[0-9]/.test(pass);
    const hasSpecial = /[^a-zA-Z0-9]/.test(pass);

    // Reward char variety more
    if (hasLower && hasUpper) score += 2;
    else if (hasLower || hasUpper) score += 1;

    if (hasDigit) score += 1;
    if (hasSpecial) score += 2;

    // Add bonus for including all char types
    if (hasLower && hasUpper && hasDigit && hasSpecial) score += 2;

    return Math.min(score, 10);

    // let score = 0;
    // if (pass.length >= 8) score += 1;
    // if (pass.length >= 12) score += 1;
    // if (/[a-z]/.test(pass)) score += 1;
    // if (/[A-Z]/.test(pass)) score += 1;
    // if (/[0-9]/.test(pass)) score += 1;
    // if (/[^a-zA-Z0-9]/.test(pass)) score += 1;
    // return Math.min(score, 6);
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
    <form onSubmit={handleSubmit} className={styles.registerForm}>
      {errorMessage && (
        <p className={`${styles.errorMessage}`}>{errorMessage}</p>
      )}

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
              <span
                className={styles.strengthText}
                style={{ color: getStrengthColor() }}
              >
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

      <button
        type="submit"
        className={`${styles.submitButton} ${loading ? styles.loading : ""}`}
        disabled={loading}
      >
        {loading ? "Creating Account..." : "Create Account"}
      </button>
    </form>
  );
}

export default RegisterForm;
