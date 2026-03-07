import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getApiUrl } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { generateSalt, deriveKeys, KDF_DEFAULTS } from "../utils/kdf";
import styles from "../styles/RegisterForm.module.css";
import QRCode from "react-qr-code";
import { useForm } from "react-hook-form";

function RegisterForm() {
  const { setAuth } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [verifyMfa, setVerifyMfa] = useState(false);
  const [user, setUser] = useState(null);
  const [userId, setUserId] = useState(null);
  const [uri, setUri] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // react-hook-form
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  // watch password for passwordStrength check
  const passwordValue = watch("password");

  const API_BASE_URL = getApiUrl();
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    setErrorMessage("");
    setLoading(true);

    try {
      if (data.password !== data.confirmPassword) {
        setErrorMessage("Passwords do not match");
        return;
      }

      if (data.password.length < 8) {
        setErrorMessage("Password must be at least 8 characters long");
        return;
      }

      // Step 1: generate a random salt client-side
      const passwordSalt = generateSalt();

      // Step 2: derive auth_key and encrypt_key from master password + salt
      // encrypt_key is kept in memory for vault operations — never sent to server
      const { authKey } = await deriveKeys(data.password, passwordSalt);

      // Step 3: register with auth_key + salt + KDF params — raw password never sent
      const res = await fetch(`${API_BASE_URL}/api/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          auth_key: authKey,
          password_salt: passwordSalt,
          kdf_algorithm: KDF_DEFAULTS.algorithm,
          kdf_iterations: KDF_DEFAULTS.iterations,
          kdf_memory: KDF_DEFAULTS.memory,
          kdf_parallelism: KDF_DEFAULTS.parallelism,
        }),
      });

      const userData = await res.json();
      if (!res.ok) {
        setErrorMessage(userData.detail || "Registration failed");
        return;
      }

      setUser({
        id: userData.user_id,
        name: userData.name,
        email: userData.email,
      });
      setUserId(userData.user_id);
      setAuth(
        { id: userData.user_id, name: userData.name, email: userData.email },
        userData.access_token,
      );

      // get_uri call
      const uriRes = await fetch(
        `${API_BASE_URL}/api/mfa?user_id=${userData.user_id}`,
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
  const handleVerifyOtp = async (data) => {
    setErrorMessage("");
    setLoading(true);

    try {
      const otpRes = await fetch(`${API_BASE_URL}/api/mfa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, otp: data.otp }),
      });

      const otpData = await otpRes.json();
      if (!otpRes.ok) {
        setErrorMessage(otpData.detail || "Invalid OTP");
        return;
      }

      setAuth(user, otpData.access_token);
      setVerifyMfa(false);
      navigate("/vault");
    } catch (err) {
      setErrorMessage(err.message || "An error occurred");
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

  const passwordStrength = calculatePasswordStrength(passwordValue);
  const getStrengthColor = () => {
    if (passwordStrength < 3) return "#dc3545";
    if (passwordStrength < 5) return "#ffa500";
    if (passwordStrength < 7) return "#4caf50";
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
      onSubmit={handleSubmit(verifyMfa ? handleVerifyOtp : onSubmit)}
      className={styles.registerForm}
    >
      {!verifyMfa && (
        <>
          <div className={styles.formGroup}>
            <label htmlFor="name">
              Full Name <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              id="name"
              placeholder="Jane Doe"
              {...register("name", { required: "Full name is required" })}
              className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
              autoFocus
            />
            {errors.name && (
              <p className={styles.errorMessage}>{errors.name.message}</p>
            )}
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="email">
              Email Address <span className={styles.required}>*</span>
            </label>
            <input
              type="email"
              id="email"
              placeholder="you@example.com"
              {...register("email", { required: "Email is required" })}
              className={`${styles.input} ${errors.email ? styles.inputError : ""}`}
            />
            {errors.email && (
              <p className={styles.errorMessage}>{errors.email.message}</p>
            )}
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password">
              Password <span className={styles.required}>*</span>
            </label>
            <div className={styles.passwordInputWrapper}>
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                placeholder="Create a strong password"
                {...register("password", { required: "Password is required" })}
                className={`${styles.input} ${errors.password ? styles.inputError : ""}`}
              />
              <button
                type="button"
                className={styles.togglePassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {errors.password && (
              <p className={styles.errorMessage}>{errors.password.message}</p>
            )}

            {passwordValue && (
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
            <label htmlFor="confirmPassword">
              Confirm Password <span className={styles.required}>*</span>
            </label>
            <input
              type={showPassword ? "text" : "password"}
              id="confirmPassword"
              placeholder="Re-enter your password"
              {...register("confirmPassword", {
                required: "Re-enter password",
              })}
              className={`${styles.input} ${errors.confirmPassword ? styles.inputError : ""}`}
            />
            {errors.confirmPassword && (
              <p className={styles.errorMessage}>
                {errors.confirmPassword.message}
              </p>
            )}
          </div>
        </>
      )}

      {verifyMfa && (
        <div className={styles.formGroup}>
          <div className={styles.qrGroup}>
            <p className={styles.qrMessage}>
              Scan this QR code with Google Authenticator and enter the OTP.
            </p>
            {uri && (
              <QRCode
                value={uri}
                size={150}
                className={styles.qrCode}
                viewBox={`0 0 150 150`}
              />
            )}
          </div>

          <label htmlFor="otp" className={styles.otpLabel}>
            Enter 6-digit code <span className={styles.required}>*</span>
          </label>
          <input
            type="text"
            id="otp"
            placeholder="123456"
            {...register("otp", {
              required: "One-time password is required",
              pattern: { value: /^\d{6}$/, message: "OTP must be 6 digits" },
            })}
            className={`${styles.otpInput} ${errors.otp ? styles.inputError : ""}`}
          />
          {errors.otp && (
            <p className={styles.errorMessage}>{errors.otp.message}</p>
          )}
        </div>
      )}

      {errorMessage && (
        <p style={{ color: "red", textAlign: "center" }}>{errorMessage}</p>
      )}

      <button
        type="submit"
        name="button"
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
