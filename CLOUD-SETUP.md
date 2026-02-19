# ☁️ Google Cloud Setup — Secure Password Manager

This guide covers deploying the frontend and backend to Google Cloud using **Cloud Run** and **Cloud SQL**.

> **The Cloud SQL database is already provisioned.** Teammates do not need to create or configure a database — just connect to the existing one.

---

## For Teammates — What You Need to Do

### Prerequisites

- [ ] [Google Cloud SDK](https://cloud.google.com/sdk/docs/install) installed
- [ ] Docker installed and running
- [ ] Access to the GCP project (ask a team lead if you don't have it)
- [ ] The database credentials (ask a team lead — do **not** share these over Slack/email in plaintext)

---

### 1. Authenticate & Configure

```bash
# Log in to Google Cloud
gcloud auth login

# Set the project
gcloud config set project secure-password-manager-485823

# Set the region
gcloud config set run/region us-central1
```

---

### 2. Configure Docker for GCP

```bash
gcloud auth configure-docker us-central1-docker.pkg.dev
```

---

### 3. Deploy the Backend

```bash
# From the /backend directory — build and push your image
docker build -t us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/backend:latest .
docker push us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/backend:latest

# Deploy to Cloud Run, connected to the shared Cloud SQL instance
gcloud run deploy spm-backend \
  --image=us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/backend:latest \
  --platform=managed \
  --region=us-central1 \
  --allow-unauthenticated \
  --add-cloudsql-instances=secure-password-manager-485823:us-central1:spm-postgres \
  --set-env-vars="DB_USER=app_user,DB_NAME=password_manager,INSTANCE_CONNECTION_NAME=secure-password-manager-485823:us-central1:spm-postgres" \
  --set-secrets="DB_PASSWORD=db-password:latest,JWT_SECRET=jwt-secret:latest"
```

---

### 4. Deploy the Frontend

```bash
# From the /frontend directory — build and push your image
docker build \
  --build-arg BACKEND_URL=https://spm-backend-440719005462.us-central1.run.app \
  -t us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/frontend:latest .

docker push us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/frontend:latest

# Deploy to Cloud Run
gcloud run deploy spm-frontend \
  --image=us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/frontend:latest \
  --platform=managed \
  --region=us-central1 \
  --allow-unauthenticated
```

---

### 5. Verify

```bash
# Check services are running
gcloud run services list --region=us-central1

# Stream backend logs
gcloud run services logs read spm-backend --region=us-central1

# Stream frontend logs
gcloud run services logs read spm-frontend --region=us-central1
```

Open https://spm-frontend-440719005462.us-central1.run.app in your browser to confirm everything is working.

---

### Pushing Updates

```bash
# Rebuild and push (e.g. backend)
docker build -t us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/backend:latest .
docker push us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/backend:latest

# Redeploy — Cloud Run will roll out with zero downtime
gcloud run deploy spm-backend \
  --image=us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/backend:latest \
  --region=us-central1
```

---

## Quick Reference

| Resource | Value |
|---|---|
| GCP Project ID | `secure-password-manager-485823` |
| Region | `us-central1` |
| Cloud SQL Connection Name | `secure-password-manager-485823:us-central1:spm-postgres` |
| Backend URL | `https://spm-backend-440719005462.us-central1.run.app` |
| Frontend URL | `https://spm-frontend-440719005462.us-central1.run.app` |
| Backend Cloud Run Service | `spm-backend` |
| Frontend Cloud Run Service | `spm-frontend` |

---

## Troubleshooting

**Can't push Docker image:** Re-run `gcloud auth configure-docker us-central1-docker.pkg.dev`. Make sure your account has the `Artifact Registry Writer` IAM role — ask a team lead to grant it if needed.

**Backend can't connect to Cloud SQL:** Confirm the `INSTANCE_CONNECTION_NAME` env var exactly matches `secure-password-manager-485823:us-central1:spm-postgres`. Also ensure your Cloud Run service account has the `Cloud SQL Client` IAM role.

**Secrets not loading:** Your Cloud Run service account needs `Secret Manager Secret Accessor`. A team lead can grant this with:
```bash
gcloud secrets add-iam-policy-binding SECRET_NAME \
  --member="serviceAccount:YOUR_SERVICE_ACCOUNT_EMAIL" \
  --role="roles/secretmanager.secretAccessor"
```

---

## For the Project Owner — One-Time Setup

> ⚠️ This section is for whoever manages the GCP project. Teammates can ignore this.

<details>
<summary>Click to expand owner setup steps</summary>

### Enable APIs
```bash
gcloud services enable \
  run.googleapis.com \
  sqladmin.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com
```

### Create Artifact Registry Repository
```bash
gcloud artifacts repositories create password-manager \
  --repository-format=docker \
  --location=us-central1
```

### Store Secrets
```bash
echo -n "YOUR_APP_USER_PASSWORD" | gcloud secrets create db-password --data-file=-
echo -n "YOUR_JWT_SECRET" | gcloud secrets create jwt-secret --data-file=-
```

### Grant Teammate IAM Access
```bash
# Repeat for each teammate
gcloud projects add-iam-policy-binding secure-password-manager-485823 \
  --member="user:TEAMMATE_EMAIL" \
  --role="roles/run.admin"

gcloud projects add-iam-policy-binding secure-password-manager-485823 \
  --member="user:TEAMMATE_EMAIL" \
  --role="roles/artifactregistry.writer"
```

</details>