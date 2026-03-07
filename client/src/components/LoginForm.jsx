import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getApiUrl } from "../utils/api";
import { deriveKeys } from "../utils/kdf";
import styles from "../styles/LoginForm.module.css";
import { argon2id } from "hash-wasm";
import { encode, decode } from "base64-arraybuffer";
import { useForm } from "react-hook-form";

function LoginForm() {
  const { setAuth } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [userId, setUserId] = useState(null);
  const [verifyMfa, setVerifyMfa] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const API_BASE_URL = getApiUrl();
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    setLoading(true);
    setError("");

    try {
      if (!verifyMfa) {
        // Step 1: fetch salt and KDF params from server
        const saltRes = await fetch(`${API_BASE_URL}/api/auth/salt`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: data.email }),
        });

        if (!saltRes.ok) {
          setError("Invalid email or password");
          return;
        }

        const { password_salt, kdf_iterations, kdf_memory } =
          await saltRes.json();

        // Step 2: derive auth_key and encrypt_key client-side using master password + salt
        const { authKey, encryptKey } = await deriveKeys(
          data.password,
          password_salt,
          {
            iterations: kdf_iterations,
            memory: kdf_memory,
            parallelism: 4,
            hashLength: 64,
          },
        );

        // Store encrypt_key in sessionStorage for vault use — never sent to server
        const encryptKeyBytes = new Uint8Array(
          encryptKey.match(/.{2}/g).map((b) => parseInt(b, 16)),
        );
        sessionStorage.setItem("encryptionKey", encode(encryptKeyBytes.buffer));

        // Step 3: send auth_key to server — master password never leaves the client
        const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email: data.email, auth_key: authKey }),
        });

        const loginData = await res.json();

        if (!res.ok) {
          setError(loginData.detail || "Incorrect email or password");
          return;
        }

        setUserId(loginData.user_id);
        setVerifyMfa(true);
        return;
      }

      // MFA verification
      const res = await fetch(`${API_BASE_URL}/api/auth/login/mfa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ user_id: userId, otp: data.otp }),
      });

      const mfaData = await res.json();

      if (!res.ok) {
        setError(mfaData.detail || "Invalid OTP");
        return;
      }

      const accessToken = mfaData.access_token;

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
      navigate("/vault");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.loginForm}>
      {!verifyMfa && (
        <>
          <div className={styles.formGroup}>
            <label htmlFor="email">
              Email Address <span className={styles.required}>*</span>
            </label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              {...register("email", { required: "Email is required" })}
              className={`${styles.input} ${
                errors.email ? styles.inputError : ""
              }`}
              autoFocus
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
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                {...register("password", {
                  required: "Password is required",
                  minLength: {
                    value: 8,
                    message: "Password must be at least 8 characters",
                  },
                })}
                className={`${styles.input} ${
                  errors.password ? styles.inputError : ""
                }`}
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
          </div>
        </>
      )}

      {verifyMfa && (
        <div className={styles.formGroup}>
          <label htmlFor="otp">
            Enter 6-Digit Code <span className={styles.required}>*</span>
          </label>
          <input
            id="otp"
            type="text"
            placeholder="123456"
            {...register("otp", {
              required: "One-time password is required",
              pattern: { value: /^\d{6}$/, message: "OTP must be 6 digits" },
            })}
            className={`${styles.input} ${errors.otp ? styles.inputError : ""}`}
          />
          {errors.otp && (
            <p className={styles.errorMessage}>{errors.otp.message}</p>
          )}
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
