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
