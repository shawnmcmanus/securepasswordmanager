import { useState, useEffect } from "react";
import styles from "../styles/EntryForm.module.css";
import PasswordGenerator from "./PasswordGenerator";
import { scorePassword, strengthLabel } from "../utils/passwordGenerator";

function EntryForm({ entry, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    serviceName: "",
    username: "",
    password: "",
    website: ""
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showGenerator, setShowGenerator] = useState(false);

  useEffect(() => {
    if (entry) {
      setFormData({
        serviceName: entry.serviceName || "",
        username: entry.username || "",
        password: entry.password || "",
        website: entry.website || ""
      });
    } else {
      // Auto-open generator for new entries
      setShowGenerator(true);
    }
  }, [entry]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleUseGeneratedPassword = (password) => {
    setFormData(prev => ({ ...prev, password }));
    setShowGenerator(false);
    setShowPassword(true);
    if (errors.password) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.password;
        return newErrors;
      });
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.serviceName.trim()) newErrors.serviceName = "Service name is required";
    if (!formData.username.trim()) newErrors.username = "Username is required";
    if (!formData.password.trim()) newErrors.password = "Password is required";
    if (formData.website && formData.website.trim()) {
      try { new URL(formData.website); }
      catch (e) { newErrors.website = "Please enter a valid URL"; }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      await onSubmit({ ...formData, id: entry?.id });
    } catch (error) {
      console.error("Form submission error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const score = scorePassword(formData.password);
  const { label: strengthText, color: strengthColor } = strengthLabel(score);

  return (
    <div className={styles.entryFormWrapper}>
    <form onSubmit={handleSubmit} className={styles.entryForm}>
      <h2 className={styles.entryFormTitle}>
        {entry ? "Edit Entry" : "Add New Entry"}
      </h2>

      {/* Service Name */}
      <div className={styles.formGroup}>
        <label htmlFor="serviceName">
          Service Name <span className={styles.required}>*</span>
        </label>
        <input
          type="text"
          id="serviceName"
          name="serviceName"
          value={formData.serviceName}
          onChange={handleChange}
          className={errors.serviceName ? styles.errorInput : ""}
          placeholder="e.g., Dropbox, Amazon"
          disabled={isSubmitting}
        />
        {errors.serviceName && (
          <span className={styles.errorMessage}>{errors.serviceName}</span>
        )}
      </div>

      {/* Username */}
      <div className={styles.formGroup}>
        <label htmlFor="username">
          Username <span className={styles.required}>*</span>
        </label>
        <input
          type="text"
          id="username"
          name="username"
          value={formData.username}
          onChange={handleChange}
          className={errors.username ? styles.errorInput : ""}
          placeholder="Enter username or email"
          disabled={isSubmitting}
        />
        {errors.username && (
          <span className={styles.errorMessage}>{errors.username}</span>
        )}
      </div>

      {/* Password */}
      <div className={styles.formGroup}>
        <div className={styles.passwordLabelRow}>
          <label htmlFor="password">
            Password <span className={styles.required}>*</span>
          </label>
          <button
            type="button"
            className={styles.generatorToggle}
            onClick={() => setShowGenerator((v) => !v)}
            disabled={isSubmitting}
          >
            {showGenerator ? "Hide generator" : "Suggest password"}
          </button>
        </div>

        <div className={styles.passwordInputRow}>
          <input
            type={showPassword ? "text" : "password"}
            id="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            className={errors.password ? styles.errorInput : ""}
            placeholder="Enter or generate a password"
            disabled={isSubmitting}
          />
          <button
            type="button"
            className={styles.showHideBtn}
            onClick={() => setShowPassword((v) => !v)}
            disabled={isSubmitting}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        {errors.password && (
          <span className={styles.errorMessage}>{errors.password}</span>
        )}

        {/* Strength indicator — shown when typing manually */}
        {formData.password && !showGenerator && (
          <div className={styles.strengthRow}>
            <div className={styles.strengthBar}>
              <div
                className={styles.strengthFill}
                style={{ width: `${score}%`, backgroundColor: strengthColor }}
              />
            </div>
            <span className={styles.strengthLabel} style={{ color: strengthColor }}>
              {strengthText}
            </span>
          </div>
        )}

        {/* Password Generator */}
        {showGenerator && (
          <PasswordGenerator
            onUse={handleUseGeneratedPassword}
            autoGenerate={true}
          />
        )}
      </div>

      {/* Website */}
      <div className={styles.formGroup}>
        <label htmlFor="website">Website URL</label>
        <input
          type="url"
          id="website"
          name="website"
          value={formData.website}
          onChange={handleChange}
          className={errors.website ? styles.errorInput : ""}
          placeholder="https://www.example.com"
          disabled={isSubmitting}
        />
        {errors.website && (
          <span className={styles.errorMessage}>{errors.website}</span>
        )}
      </div>

      {/* Actions */}
      <div className={styles.formActions}>
        <button
          type="button"
          onClick={onCancel}
          className={`${styles.button} ${styles.buttonCancel}`}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button
          type="submit"
          className={`${styles.button} ${styles.buttonSubmit}`}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Saving..." : entry ? "Update" : "Add Entry"}
        </button>
      </div>
    </form>
    </div>
  );
}

export default EntryForm;