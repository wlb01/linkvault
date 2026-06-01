# LinkVault

Proyecto fullstack para guardar y organizar enlaces. Estructura base con frontend React y API FastAPI.

## Requisitos

- **Node.js** 20+ (frontend)
- **Python** 3.11 (backend)
- **PostgreSQL** (opcional por ahora; la API arranca sin base de datos)

## Frontend (`/frontend`)

Stack: React, Vite, TypeScript, Tailwind CSS.

```bash
cd frontend
npm install
npm run dev
```

La app queda en [http://localhost:5173](http://localhost:5173).

Otros comandos:

```bash
npm run build   # compilación de producción
npm run preview # vista previa del build
```

## Backend (`/backend`)

Stack: FastAPI, Uvicorn.

```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1

# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # Windows: copy .env.example .env
```

Edita `.env` con tus valores (`DATABASE_URL`, `SECRET_KEY`, `ANTHROPIC_API_KEY`).

Arrancar la API:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- API: [http://localhost:8000](http://localhost:8000)
- Health: `GET /` → `{"status": "ok"}`
- Docs: [http://localhost:8000/docs](http://localhost:8000/docs)

## Estructura

```
LinkVault/
├── frontend/     # React + Vite + Tailwind
├── backend/      # FastAPI
├── README.md
└── .gitignore
```
