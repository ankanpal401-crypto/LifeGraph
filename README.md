# LifeGraph
### Personal Digital Memory Reconstruction Engine

A personal knowledge and memory management platform for organizing, connecting, searching, and rediscovering digital information.

## Features
- User registration and authentication
- Personal memory management
- Document upload and management
- Semantic memory search
- Knowledge graph visualization
- Timeline exploration
- Notifications
- Super Admin dashboard
- Login activity monitoring
- User-specific data access controls

## Technology Stack
**Frontend:** React, Vite, JavaScript, Axios, React Router, React Flow, Recharts, Lucide React.

**Backend:** Python, FastAPI, SQLAlchemy, SQLite, ChromaDB, NetworkX, Sentence Transformers, JWT.

## Project Structure
- `backend/` - FastAPI application
- `frontend/` - React application
- `research/` - Research materials

## Local Development

### Backend
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API documentation: http://127.0.0.1:8000/docs

### Frontend
```powershell
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

## Security
- Password hashing
- JWT authentication
- Super Admin authorization
- User-specific access controls
- Environment files and local databases excluded from Git

## Project Status
Under active development.

## Author
Ankan Pal
