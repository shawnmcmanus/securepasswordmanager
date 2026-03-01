import { useState, useEffect } from "react";
import { generatePassword, scorePassword, strengthLabel } from "../utils/passwordGenerator";
import styles from "../styles/Passwordgenerator.module.css";

/**
 * PasswordGenerator
 * -----------------
 * Displays a password suggestion with controls for length and character
 * types. Calls onUse(password) when the user accepts the suggestion.
 *
 * Props:
 *   onUse(password) — called when user clicks "Use This Password"
 *   autoGenerate    — if true, generates a password on mount
 */
function PasswordGenerator({ onUse, autoGenerate = true }) {
  const [options, setOptions] = useState({
    length: 20,
    uppercase: true,
    lowercase: true,
    numbers: true,
    special: true,
  });
  const [generated, setGenerated] = useState("");
  const [copied, setCopied] = useState(false);

  // Auto-generate on mount and when options change
  useEffect(() => {
    if (autoGenerate) {
      setGenerated(generatePassword(options));
    }
  }, [options, autoGenerate]);

  const handleRegenerate = () => {
    setGenerated(generatePassword(options));
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!generated) return;
    await navigator.clipboard.writeText(generated);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUse = () => {
    if (generated && onUse) onUse(generated);
  };

  const toggle = (key) => {
    // Prevent turning off all options
    const nextOptions = { ...options, [key]: !options[key] };
    const anyOn = nextOptions.uppercase || nextOptions.lowercase
      || nextOptions.numbers || nextOptions.special;
    if (!anyOn) return;
    setOptions(nextOptions);
  };

  const score = scorePassword(generated);
  const { label, color } = strengthLabel(score);

  return (
    <div className={styles.generator}>
      <div className={styles.header}>
        <span className={styles.title}>Password Generator</span>
        <button
          type="button"
          className={styles.regenerateBtn}
          onClick={handleRegenerate}
          title="Generate new password"
        >
          ↻ Regenerate
        </button>
      </div>

      {/* Generated password display */}
      <div className={styles.passwordDisplay}>
        <span className={styles.passwordText}>{generated}</span>
        <button
          type="button"
          className={styles.copyBtn}
          onClick={handleCopy}
          title="Copy to clipboard"
        >
          {copied ? "✓ Copied" : "Copy"}
        </button>
      </div>

      {/* Strength bar */}
      <div className={styles.strengthRow}>
        <div className={styles.strengthBar}>
          <div
            className={styles.strengthFill}
            style={{ width: `${score}%`, backgroundColor: color }}
          />
        </div>
        <span className={styles.strengthLabel} style={{ color }}>
          {label}
        </span>
      </div>

      {/* Length slider */}
      <div className={styles.lengthRow}>
        <label className={styles.optionLabel}>Length</label>
        <div className={styles.sliderWrapper}>
          <input
            type="range"
            min={8}
            max={40}
            value={options.length}
            onChange={(e) => setOptions({ ...options, length: Number(e.target.value) })}
            className={styles.slider}
          />
        </div>
        <span className={styles.lengthValue}>{options.length}</span>
      </div>

      {/* Character type toggles */}
      <div className={styles.togglesRow}>
        {[
          { key: "uppercase", label: "A–Z" },
          { key: "lowercase", label: "a–z" },
          { key: "numbers",   label: "0–9" },
          { key: "special",   label: "!@#" },
        ].map(({ key, label: toggleLabel }) => (
          <button
            key={key}
            type="button"
            className={`${styles.toggle} ${options[key] ? styles.toggleOn : styles.toggleOff}`}
            onClick={() => toggle(key)}
          >
            {toggleLabel}
          </button>
        ))}
      </div>

      {/* Use button */}
      <button
        type="button"
        className={styles.useBtn}
        onClick={handleUse}
        disabled={!generated}
      >
        Use This Password
      </button>
    </div>
  );
}

export default PasswordGenerator;