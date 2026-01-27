CREATE TABLE users (
  user_id SERIAL PRIMARY KEY,
  name VARCHAR(255),
  email TEXT UNIQUE NOT NULL,
  password_verifier BYTEA NOT NULL,
  password_salt BYTEA NOT NULL,
  kdf_algorithm TEXT NOT NULL,
  kdf_iterations INTEGER NOT NULL,
  kdf_memory INTEGER,
  kdf_parallelism INTEGER NOT NULL DEFAULT 1,
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  mfa_secret_key BYTEA,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE vault_items (
  vault_item_id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  encrypted_data BYTEA NOT NULL,
  iv BYTEA NOT NULL,
  auth_tag BYTEA NOT NULL,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);
