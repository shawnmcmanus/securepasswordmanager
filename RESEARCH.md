# Secure Password Manager – Architecture Research

## Overview

This document summarizes the research conducted to inform the architecture and security design of the Secure Password Manager (SPM) project. The primary goal of this research is to identify best practices for securely storing and managing user credentials in a web-based application while minimizing the impact of potential backend or database compromises.

The SPM is designed using a **zero-knowledge architecture**, meaning the server never has access to users’ plaintext passwords or encryption keys. All sensitive cryptographic operations occur on the client side, and only encrypted data is transmitted and stored.

---

## Threat Model

The architecture is designed to mitigate the following threats:

- Backend database breaches  
- Compromised application servers  
- Insider access to stored user data  
- Network interception of traffic  
- Password reuse and weak password selection by users  

The system assumes:
- The client device is trusted at the time of use  
- Cryptographic libraries used are correctly implemented and audited  
- TLS is enforced for all network communication  

---

## Zero-Knowledge Architecture

### Motivation

Traditional password storage systems rely on hashing user passwords on the server and storing them in a database. While this protects login credentials, it does not protect stored website passwords from server-side compromise.

A zero-knowledge password manager addresses this limitation by ensuring:

- The master password is **never sent to the server**
- Encryption keys are **derived locally**
- The backend stores only encrypted vault data and verification material

This approach significantly limits the damage of a backend breach, as attackers cannot decrypt user vaults without the master password.

---

## Key Derivation Strategy

### Master Password and Salt

When a user registers:
- The user chooses a master password  
- A cryptographically secure random salt is generated on the client  
- The salt is stored in the backend database  

The salt ensures that identical passwords produce different derived keys and protects against precomputed attacks.

---

### Master Key Derivation

A **Key Derivation Function (KDF)** is used to derive a master key from the master password and salt.

Researched options include:
- Argon2id (preferred)
- PBKDF2 (fallback option)

Argon2id is recommended due to its resistance to GPU and ASIC attacks and its memory-hard design.

---

### Key Separation via HKDF

From the master key, two independent subkeys are derived using HKDF:

- **Encryption Key** – used to encrypt and decrypt the password vault  
- **Authentication Key** – used to verify the correctness of the master password  

Key separation ensures that cryptographic operations remain isolated and prevents key reuse vulnerabilities.

---

## Vault Encryption

### Encryption Algorithm

The password vault is encrypted using:

- **AES-256-GCM**

AES-GCM provides:
- Confidentiality (encryption)
- Integrity and authenticity (authenticated encryption)

A unique Initialization Vector (IV) is generated for each encryption operation and stored alongside the encrypted vault.

---

### Stored Vault Data

The backend stores:
- Encrypted vault data  
- Initialization vector (IV)  
- User-specific salt  
- Password verifier  

No plaintext credentials or encryption keys are stored.

---

## Password Verification Without Storing Passwords

To verify the master password during login without storing it:

- The authentication key is hashed using a cryptographic hash function  
- The resulting value is stored as a **password verifier**

During login:
1. The user enters their master password  
2. The same key derivation steps are repeated locally  
3. A new verifier is computed  
4. The computed verifier is compared to the stored verifier  

If they match, the master password is correct.

---

## Multi-Factor Authentication (MFA)

Multi-factor authentication is implemented as an additional security layer during login.

Researched MFA approach:
- Time-based One-Time Passwords (TOTP)
- Implemented using standard algorithms (RFC 6238)

MFA protects against:
- Stolen master passwords  
- Credential stuffing attacks  

---

## Client-Side Cryptography

All cryptographic operations related to user secrets occur on the client side, including:

- Key derivation  
- Vault encryption and decryption  
- Password verification computation  

This design ensures that even a fully compromised backend cannot decrypt stored vaults.

---

## Secure Backend Storage

Although the backend does not have access to plaintext data, additional protections are applied:

- Enforced TLS for all communication  
- Encryption-at-rest for database storage  
- Least-privilege access controls  
- Secure authentication tokens for API access  

These measures provide defense-in-depth and reduce the attack surface.

---

## Cloud Hosting Considerations

The backend is deployed using managed cloud services to reduce operational risk.

Security measures include:
- HTTPS enforcement  
- Firewall and network access restrictions  
- IAM roles with least privilege  
- Logging and monitoring of access events  
- Automated backups and patching  

---

## References

- OWASP Cheat Sheet Series – Password Storage and Cryptographic Storage  
- NIST Special Publication 800-63B – Digital Identity Guidelines  
- RFC 4106 – Galois/Counter Mode (GCM)  
- RFC 5869 – HMAC-based Extract-and-Expand Key Derivation Function (HKDF)  
- Provos, N., & Mazieres, D. (1999). *A Future-Adaptable Password Scheme*  
- Argon2 Password Hashing Competition (PHC)  

---

## Summary

This research informed a security-first architecture designed to minimize trust in the backend while maintaining usability. By combining zero-knowledge principles, modern cryptography, and defense-in-depth infrastructure practices, the Secure Password Manager aims to provide strong protection against common credential storage threats while remaining practical for real-world use.