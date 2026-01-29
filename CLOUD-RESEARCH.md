# Cloud Research – Google Cloud Platform (GCP) Deployment

## Overview

This document outlines the research and rationale behind the cloud infrastructure choices for the Secure Password Manager (SPM) project. The backend of the application will be deployed using **Google Cloud Platform (GCP)**, with a focus on security, scalability, and minimizing operational complexity.

The chosen architecture prioritizes managed services and secure defaults in order to reduce the risk of misconfiguration while supporting the project’s zero-knowledge security model.

---

## Cloud Security Model

GCP follows a **shared responsibility model**, where Google secures the underlying infrastructure (physical data centers, networking, and hardware), while the project team is responsible for securely configuring applications, access controls, and data handling.

This project explicitly addresses the application-side responsibilities through encryption, access control, and secure deployment practices.

---

## Selected GCP Services

### Cloud Run (Backend API Hosting)

**Cloud Run** is selected to host the backend API service.

Reasons for selection:
- Fully managed container execution environment
- Automatic HTTPS and TLS termination
- Built-in scaling and isolation
- No server management or patching required
- Supports containerized FastAPI applications

Cloud Run allows the team to focus on application security rather than infrastructure maintenance while providing strong default security controls.

---

### Cloud SQL (PostgreSQL)

**Cloud SQL for PostgreSQL** is used as the primary database.

Security features leveraged:
- Encryption at rest enabled by default
- TLS-encrypted connections
- Automated backups and point-in-time recovery
- Managed patching and updates

The database stores only encrypted vault data, salts, and password verifiers. No plaintext credentials or encryption keys are stored.

---

### Cloud Storage + Cloud CDN (Frontend Hosting)

**Google Cloud Storage** is used to host the frontend as a static web application, with **Cloud CDN** and an HTTPS Load Balancer used for global delivery.

Frontend build artifacts (HTML, CSS, JavaScript) are generated at build time and uploaded to a private storage bucket configured for static website hosting.

Reasons for selection:

- Static hosting minimizes attack surface (no server-side execution)
- Automatic HTTPS via Google-managed TLS certificates
- Global content delivery through Cloud CDN
- Low cost and minimal operational overhead
- Strong separation between frontend and backend services

Security considerations:

- No secrets or encryption keys are embedded in frontend assets
- All cryptographic operations occur client-side in the user’s browser
- API requests are restricted to HTTPS backend endpoints
- The backend treats all frontend requests as untrusted (zero-trust model)

This approach ensures that a compromise of the frontend hosting environment does not expose sensitive user data.

### Secret Manager

**GCP Secret Manager** is used to securely store sensitive configuration values, including:
- Database credentials
- JWT signing secrets
- MFA-related encryption keys

Secrets are never hardcoded in source code or stored in version control. Access is granted only to the Cloud Run service account using least-privilege IAM policies.

---

### Identity and Access Management (IAM)

GCP IAM is used to enforce **least privilege access** across all cloud resources.

Key practices:
- Dedicated service accounts for backend services
- No use of root or owner roles for application components
- MFA enabled for all administrative accounts
- Fine-grained permissions assigned only as required

This reduces the blast radius of compromised credentials or misconfigurations.

---

## Network and Access Controls

- Backend API is exposed only via HTTPS
- Cloud SQL instances are not publicly writable
- Firewall rules restrict access to required ports and services only
- Optional private networking is considered to further reduce exposure

These controls minimize the attack surface of the deployed system.

---

## Encryption Strategy

Although the SPM uses client-side encryption to protect user vaults, additional cloud-level encryption is applied for defense-in-depth:

- TLS encryption for all data in transit
- Encryption-at-rest for database storage and backups
- Secure key handling via Secret Manager

This layered approach ensures that even if one layer is compromised, additional protections remain in place.

---

## Logging and Monitoring

GCP’s built-in logging and monitoring tools are used to observe system behavior and detect anomalies.

Enabled features:
- Request and error logging for backend services
- Audit logs for administrative actions
- Basic monitoring dashboards for uptime and resource usage

Sensitive data is explicitly excluded from logs.

---

## Deployment Strategy

The backend application is deployed as a containerized service.

Deployment approach:
1. Backend is containerized using Docker
2. Container is deployed to Cloud Run
3. Environment variables are injected securely via GCP configuration
4. Separate environments are maintained for staging and production

This approach ensures reproducible builds and safer iteration.

---

## Backup and Recovery

- Automated Cloud SQL backups are enabled
- Backup retention policies are configured
- Restore procedures are documented and tested during development

Backups protect against accidental deletion, corruption, or infrastructure failure.

---

## Security Validation

As part of deployment validation, the team will verify:
- All external traffic uses HTTPS
- No secrets are present in source control or container images
- The database contains only encrypted data
- The backend cannot decrypt user vault contents

These checks support the project’s zero-knowledge security claims.

---

## Limitations and Non-Goals

- The system does not attempt to defend against a fully compromised client device
- Advanced intrusion detection and DDoS mitigation are out of scope
- The deployment is designed for educational and demonstration purposes, not enterprise-scale production use

---

## Summary

Google Cloud Platform provides a secure and managed environment that aligns well with the Secure Password Manager’s architecture. By leveraging Cloud Run, Cloud SQL, Secret Manager, and IAM, the project achieves strong security defaults, minimal operational overhead, and a clear separation of responsibilities.

This cloud setup supports the project’s goal of securely storing encrypted credentials while limiting the trust placed in backend infrastructure.

---

## References

- Google Cloud Shared Responsibility Model
- Google Cloud Run Documentation
- Google Cloud SQL Security Documentation
- Google Cloud IAM Best Practices
- OWASP Cloud-Native Application Security Guidelines
