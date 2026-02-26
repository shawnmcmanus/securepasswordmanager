/**
 * passwordGenerator.js
 * --------------------
 * Generates cryptographically secure random passwords using the
 * Web Crypto API (crypto.getRandomValues).
 */

const LOWERCASE = "abcdefghijklmnopqrstuvwxyz";
const UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const NUMBERS = "0123456789";
const SPECIAL = "!@#$%^&*()_+-=[]{}|;:,.<>?";

/**
 * Generate a strong random password.
 *
 * @param {object} options
 * @param {number} options.length - Password length (default 20)
 * @param {boolean} options.uppercase - Include uppercase letters
 * @param {boolean} options.lowercase - Include lowercase letters
 * @param {boolean} options.numbers - Include numbers
 * @param {boolean} options.special - Include special characters
 * @returns {string} Generated password
 */
export function generatePassword({
  length = 20,
  uppercase = true,
  lowercase = true,
  numbers = true,
  special = true,
} = {}) {
  let charset = "";
  const guaranteed = [];

  if (lowercase) { charset += LOWERCASE; guaranteed.push(randomChar(LOWERCASE)); }
  if (uppercase) { charset += UPPERCASE; guaranteed.push(randomChar(UPPERCASE)); }
  if (numbers)   { charset += NUMBERS;   guaranteed.push(randomChar(NUMBERS));   }
  if (special)   { charset += SPECIAL;   guaranteed.push(randomChar(SPECIAL));   }

  // Fallback if nothing selected
  if (!charset) {
    charset = LOWERCASE + NUMBERS;
    guaranteed.push(randomChar(LOWERCASE));
  }

  // Fill remaining length with random chars from full charset
  const remaining = length - guaranteed.length;
  const fillerArray = new Uint32Array(remaining);
  crypto.getRandomValues(fillerArray);
  const filler = Array.from(fillerArray).map((n) => charset[n % charset.length]);

  // Shuffle guaranteed + filler together
  const combined = [...guaranteed, ...filler];
  const shuffled = cryptoShuffle(combined);

  return shuffled.join("");
}

/**
 * Score password strength from 0–100.
 * @param {string} password
 * @returns {number} Score 0–100
 */
export function scorePassword(password) {
  if (!password) return 0;
  let score = 0;

  // Length scoring
  if (password.length >= 8)  score += 10;
  if (password.length >= 12) score += 15;
  if (password.length >= 16) score += 15;
  if (password.length >= 20) score += 10;

  // Character variety
  if (/[a-z]/.test(password)) score += 10;
  if (/[A-Z]/.test(password)) score += 10;
  if (/[0-9]/.test(password)) score += 10;
  if (/[^a-zA-Z0-9]/.test(password)) score += 20;

  return Math.min(score, 100);
}

/**
 * Get label and color for a password strength score.
 * @param {number} score - 0–100
 * @returns {{ label: string, color: string }}
 */
export function strengthLabel(score) {
  if (score < 30) return { label: "Weak",   color: "#dc3545" };
  if (score < 60) return { label: "Fair",   color: "#ffc107" };
  if (score < 80) return { label: "Good",   color: "#87cc2a" };
  return              { label: "Strong", color: "#03771e" };
}

// -------------------------------------------------------------------
// Helpers
// -------------------------------------------------------------------
function randomChar(str) {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return str[arr[0] % str.length];
}

function cryptoShuffle(arr) {
  const result = [...arr];
  const randoms = new Uint32Array(result.length);
  crypto.getRandomValues(randoms);
  for (let i = result.length - 1; i > 0; i--) {
    const j = randoms[i] % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}