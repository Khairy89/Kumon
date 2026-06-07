# Kumon Subtraction Web App

This web version keeps the original Tkinter app's column subtraction and borrowing visual, then adds a child-friendly practice flow, stars, sound effects, progress tracking, and a small parent dashboard..

## Project Structure

- `frontend/` - Next.js + React app
- `backend/` - FastAPI app

## Run Locally

Start the backend:

```powershell
cd web\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Start the frontend in another terminal:

```powershell
cd web\frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

The frontend uses `NEXT_PUBLIC_API_URL` when set. By default it calls `http://localhost:8000`.
