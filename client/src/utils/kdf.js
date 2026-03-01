/**
 * kdf.js
 * -------
 * Client-side key derivation using Argon2id via hash-wasm.
 *
 * Architecture:
 *   master_password + salt → Argon2id KDF → 64 bytes
 *     - First 32 bytes  → auth_key   (sent to server for login verification)
 *     - Last  32 bytes  → encrypt_key (used locally to decrypt vault — NEVER sent to server)
 *
 * The server never sees the master password or encrypt_key.
 */

import { argon2id } from "hash-wasm";

// -------------------------------------------------------------------
// KDF parameters — must match what is stored in the DB per user.
// These are the defaults used at registration. At login, the server
// returns the stored params so the same keys are always derived.
// -------------------------------------------------------------------
export const KDF_DEFAULTS = {
  algorithm: "argon2id",
  iterations: 3,       // time_cost
  memory: 65536,       // 64 MB in KiB
  parallelism: 4,
  hashLength: 64,      // 64 bytes → split into auth_key + encrypt_key
};


/**
 * Generate a cryptographically secure random salt.
 * Uses the Web Crypto API — available in all modern browsers.
 *
 * @param {number} byteLength - Salt length in bytes (default 32 = 256 bits)
 * @returns {string} Base64-encoded salt safe for JSON and DB storage
 */
export function generateSalt(byteLength = 32) {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
  return btoa(String.fromCharCode(...bytes));
}


/**
 * Derive auth_key and encrypt_key from the master password and salt.
 *
 * @param {string} masterPassword - The user's master password (plaintext)
 * @param {string} saltBase64 - Base64-encoded salt from generateSalt() or server
 * @param {object} params - KDF parameters (defaults to KDF_DEFAULTS)
 * @returns {{ authKey: string, encryptKey: string }} Hex-encoded keys
 */
export async function deriveKeys(masterPassword, saltBase64, params = KDF_DEFAULTS) {
  // Decode base64 salt to Uint8Array for hash-wasm
  const saltBytes = Uint8Array.from(atob(saltBase64), (c) => c.charCodeAt(0));

  const hash = await argon2id({
    password: masterPassword,
    salt: saltBytes,
    iterations: params.iterations,
    memorySize: params.memory,
    parallelism: params.parallelism,
    hashLength: params.hashLength,
    outputType: "hex",
  });

  // Split 64-byte output in half
  const authKey = hash.slice(0, 64);       // first 32 bytes as hex
  const encryptKey = hash.slice(64, 128);  // last 32 bytes as hex

  return { authKey, encryptKey };
}