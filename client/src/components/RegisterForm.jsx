import { useState } from 'react';
import styles from '../styles/RegisterForm.module.css';

function RegisterForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert('Passwords do not match!');
      return;
    }

    if (password.length < 8) {
      alert('Password must be at least 8 characters long');
      return;
    }

    setLoading(true);

    // Simulate API call
    setTimeout(() => {
      alert(`Registration attempt for: ${email}\n\nIn a real app, this would create a new account.`);
      setLoading(false);
    }, 1000);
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
    if (passwordStrength < 3) return '#dc3545';
    if (passwordStrength < 5) return '#ffc107';
    if (passwordStrength < 7) return '#87ff07ff';
    return '#03771eff';
  };

  const getStrengthText = () => {
    if (passwordStrength < 3) return 'Weak';
    if (passwordStrength < 5) return 'Fair';
    if (passwordStrength < 7) return 'Good';
    return 'Strong';
  };

  return (
    <form onSubmit={handleSubmit} className={styles.registerForm}>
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
            type={showPassword ? 'text' : 'password'}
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
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>

        {password && (
          <div className={styles.passwordStrength}>
            <div className={styles.strengthLabels}>
              <span>Strength:</span>
              <span className={styles.strengthText} style={{ color: getStrengthColor() }}>
                {getStrengthText()}
              </span>
            </div>
            <div className={styles.strengthBar}>
              <div
                className={styles.strengthFill}
                style={{ width: `${(passwordStrength / 10) * 100}%`, backgroundColor: getStrengthColor() }}
              />
            </div>
          </div>
        )}
      </div>

      <div className={styles.formGroup}>
        <label>Confirm Password</label>
        <input
          type={showPassword ? 'text' : 'password'}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          placeholder="Re-enter your password"
        />
      </div>

      <button
        type="submit"
        className={`${styles.submitButton} ${loading ? styles.loading : ''}`}
        disabled={loading}
      >
        {loading ? 'Creating Account...' : 'Create Account'}
      </button>
    </form>
  );
}

export default RegisterForm;
