# secure-password-manager

### Project Set Up

This project uses:

- Python (FastAPI) for the backend
- React (Vite, JavaScript) for the frontend
  The frontend and backend run separately during development.

To set up and run the backend, run these commands

```
cd server
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

To set up the frontend, run these commands

```
cd client
npm install
npm run dev
```

You can also run the following commands to set up your `.env`.

```
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### DB set up 
1. Start up postgres
`brew services start postgresql@16`
2. Run `psql postgres` to start the server.
3. Run the commands

```
CREATE DATABASE password_manager;
CREATE USER pm_user WITH PASSWORD 'yourpassword';
GRANT ALL PRIVILEGES ON DATABASE password_manager TO pm_user;
```

4. Connect to the database with the command: `\c password_manager`
5. Grant db permissions

```
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO pm_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO pm_user;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT ALL ON TABLES TO pm_user;
```

6. Run the schema file
`psql password_manager < app/db/schema.sql`

7. Update you `.env` file with your db port and password

### Cloud setup for local development
1. Create an account for [Google Cloud](https://cloud.google.com/sdk) with your school email. Download [Google Cloud CLI](https://cloud.google.com/cli).
2. Authenticate
```
gcloud auth login
gcloud config set project <Project ID>
```
3. Start Cloud SQL Proxy
```
cloud-sql-proxy <Project ID>:us-central1:spm-postgres --port 5432
```
4. Backend Setup

This is the same setup as above except make sure the database url in your .env file is as follows:
```
DATABASE_URL=postgresql+psycopg2://pm_user:<DB_PASSWORD>@localhost:5432/password_manager
```
5. (a) Initialize Tables and Start Backend
```
python create_tables
```
5. (b) Start Backend:
```
uvicorn app.main:ap --reload
```
5. (c) Backend:
```
http://127.0.0.1:8000
```
6. Health Check:
```
curl http://127.0.0.1:8000/health
```