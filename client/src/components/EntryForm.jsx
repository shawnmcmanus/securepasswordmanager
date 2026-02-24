import { useState, useEffect } from "react";
import styles from "../styles/EntryForm.module.css";

function EntryForm({ entry, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    serviceName: "",
    username: "",
    password: "",
    website: ""
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (entry) {
      setFormData({
        serviceName: entry.serviceName || "",
        username: entry.username || "",
        password: entry.password || "",
        website: entry.website || ""
      });
    }
  }, [entry]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const validate = () => {
    const newErrors = {};
    
    if (!formData.serviceName.trim()) {
      newErrors.serviceName = "Service name is required";
    }
    
    if (!formData.username.trim()) {
      newErrors.username = "Username is required";
    }
    
    if (!formData.password.trim()) {
      newErrors.password = "Password is required";
    }
    
    // Optional: validate website URL format
    if (formData.website && formData.website.trim()) {
      try {
        new URL(formData.website);
      } catch (e) {
        newErrors.website = "Please enter a valid URL";
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) {
      return;
    }
    
    setIsSubmitting(true);
    try {
      await onSubmit({
        ...formData,
        id: entry?.id
      });
    } catch (error) {
      console.error("Form submission error:", error);
      // Error handling is done by parent component
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.entryForm}>
      <h2 className={styles.entryFormTitle}>
        {entry ? "Edit Entry" : "Add New Entry"}
      </h2>
      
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
          className={errors.serviceName ? styles.errorInput : ''}
          placeholder="e.g., Dropbox, Amazon"
          disabled={isSubmitting}
        />
        {errors.serviceName && (
          <span className={styles.errorMessage}>{errors.serviceName}</span>
        )}
      </div>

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
          className={errors.username ? styles.errorInput : ''}
          placeholder="Enter username or email"
          disabled={isSubmitting}
        />
        {errors.username && (
          <span className={styles.errorMessage}>{errors.username}</span>
        )}
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="password">
          Password <span className={styles.required}>*</span>
        </label>
        <input
          type="password"
          id="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          className={errors.password ? styles.errorInput : ''}
          placeholder="Enter password"
          disabled={isSubmitting}
        />
        {errors.password && (
          <span className={styles.errorMessage}>{errors.password}</span>
        )}
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="website">
          Website URL
        </label>
        <input
          type="url"
          id="website"
          name="website"
          value={formData.website}
          onChange={handleChange}
          className={errors.website ? styles.errorInput : ''}
          placeholder="https://www.example.com"
          disabled={isSubmitting}
        />
        {errors.website && (
          <span className={styles.errorMessage}>{errors.website}</span>
        )}
      </div>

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
  );
}

export default EntryForm;
