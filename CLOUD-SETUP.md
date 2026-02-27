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

### 3. Grant Secret Manager Permissions

> ⚠️ **This step is required before deploying.** Cloud Run needs permission to read secrets or the deployment will fail.

Run the following for each secret:

```bash
gcloud secrets add-iam-policy-binding db-password \
  --member="serviceAccount:440719005462-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding jwt-secret \
  --member="serviceAccount:440719005462-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

> ⚠️ **Important:** If you ever update a secret (add a new version), you must re-run the `add-iam-policy-binding` commands above — permissions are reset when a new secret version is created.

---

### 4. Deploy the Backend

```bash
# From the /backend directory — build and push your image
docker build -t us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/backend:latest .
docker push us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/backend:latest

# Deploy to Cloud Run
gcloud run deploy spm-backend \
  --image=us-central1-docker.pkg.dev/secure-password-manager-485823/password-manager/backend:latest \
  --platform=managed \
  --region=us-central1 \
  --allow-unauthenticated \
  --add-cloudsql-instances=secure-password-manager-485823:us-central1:spm-postgres \
  --set-env-vars="DB_USER=pm_user,DB_NAME=password_manager,INSTANCE_CONNECTION_NAME=secure-password-manager-485823:us-central1:spm-postgres,ACCESS_TTL_MINUTES=15,REFRESH_TTL_DAYS=7" \
  --set-secrets="DB_PASSWORD=db-password:latest,JWT_SECRET=jwt-secret:latest,SECRET_KEY=jwt-secret:latest"
```

> **Note:** `DB_USER` is `pm_user` — this is the correct database user as set up in Cloud SQL. Do not change this to `app_user`.

---

### 5. Deploy the Frontend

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

### 6. Verify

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

## Environment Variables Reference

All required environment variables for the backend:

| Variable | Type | Value / Source |
|---|---|---|
| `DB_USER` | Plain env var | `pm_user` |
| `DB_NAME` | Plain env var | `password_manager` |
| `INSTANCE_CONNECTION_NAME` | Plain env var | `secure-password-manager-485823:us-central1:spm-postgres` |
| `ACCESS_TTL_MINUTES` | Plain env var | `15` |
| `REFRESH_TTL_DAYS` | Plain env var | `7` |
| `DB_PASSWORD` | Secret | `db-password:latest` |
| `JWT_SECRET` | Secret | `jwt-secret:latest` |
| `SECRET_KEY` | Secret | `jwt-secret:latest` |

---

## Quick Reference

| Resource | Value |
|---|---|
| GCP Project ID | `secure-password-manager-485823` |
| Region | `us-central1` |
| Cloud SQL Instance | `spm-postgres` |
| Cloud SQL Connection Name | `secure-password-manager-485823:us-central1:spm-postgres` |
| Database Name | `password_manager` |
| Database User | `pm_user` |
| Backend URL | `https://spm-backend-440719005462.us-central1.run.app` |
| Frontend URL | `https://spm-frontend-440719005462.us-central1.run.app` |
| Backend Cloud Run Service | `spm-backend` |
| Frontend Cloud Run Service | `spm-frontend` |
| Cloud Run Service Account | `440719005462-compute@developer.gserviceaccount.com` |

---

## Troubleshooting

**Can't push Docker image:** Re-run `gcloud auth configure-docker us-central1-docker.pkg.dev`. Make sure your account has the `Artifact Registry Writer` IAM role — ask a team lead to grant it if needed.

**Backend can't connect to Cloud SQL:** Confirm the `INSTANCE_CONNECTION_NAME` env var exactly matches `secure-password-manager-485823:us-central1:spm-postgres`. Also ensure your Cloud Run service account has the `Cloud SQL Client` IAM role.

**"No database URL configured" error on startup:** One or more of the database env vars (`DB_USER`, `DB_NAME`, `INSTANCE_CONNECTION_NAME`, `DB_PASSWORD`) is missing from the Cloud Run revision. Verify all are present under the revision's Configuration tab in the Cloud Console.

**"Permission denied on secret" error during deploy:** The Cloud Run service account doesn't have access to the secret. Re-run the `gcloud secrets add-iam-policy-binding` commands in Step 3. This also happens after adding a new secret version.

**"Cannot update environment variable to string literal because it has already been set with a different type" error:** A variable is stored as a Secret reference but you're trying to set it as a plain env var (or vice versa). Use `--set-secrets` for secrets and `--set-env-vars` for plain variables, matching how they were originally configured.

**Secrets not loading:** Your Cloud Run service account needs `Secret Manager Secret Accessor`. A team lead can grant this with:
```bash
gcloud secrets add-iam-policy-binding SECRET_NAME \
  --member="serviceAccount:440719005462-compute@developer.gserviceaccount.com" \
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
echo -n "YOUR_PM_USER_PASSWORD" | gcloud secrets create db-password --data-file=-
echo -n "YOUR_JWT_SECRET" | gcloud secrets create jwt-secret --data-file=-
```

### Create Database User
```bash
gcloud sql users set-password pm_user \
  --instance=spm-postgres \
  --password=YOUR_PM_USER_PASSWORD
```

### Grant Service Account Permissions
```bash
# Cloud SQL access
gcloud projects add-iam-policy-binding secure-password-manager-485823 \
  --member="serviceAccount:440719005462-compute@developer.gserviceaccount.com" \
  --role="roles/cloudsql.client"

# Secret Manager access
gcloud secrets add-iam-policy-binding db-password \
  --member="serviceAccount:440719005462-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding jwt-secret \
  --member="serviceAccount:440719005462-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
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