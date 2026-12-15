
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.sqlite_db import init_db

from app.routes.memory_routes import router as memory_router
from app.routes.auth_routes import router as auth_router
from app.routes.import_routes import router as document_router
from app.routes.graph_routes import router as graph_router
from app.routes.search_routes import router as search_router
from app.routes.notification_routes import router as notification_router
from app.routes.admin_routes import router as admin_router

# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="LifeGraph API",
    description="Personal Digital Memory Reconstruction Engine",
    version="1.0.0"
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==========================================
# DATABASE STARTUP
# ==========================================

@app.on_event("startup")
def startup():
    init_db()


# ==========================================
# HOME ROUTE
# ==========================================

@app.get("/")
def home():
    return {
        "success": True,
        "message": "Welcome to LifeGraph API!"
    }


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/api/health")
def health():
    return {
        "success": True,
        "application": "LifeGraph",
        "status": "running",
        "database": "SQLite",
        "architecture": "Local"
    }


# ==========================================
# REGISTER API ROUTERS
# ==========================================

app.include_router(memory_router)
app.include_router(auth_router)
app.include_router(document_router)
app.include_router(graph_router)
app.include_router(search_router)
app.include_router(notification_router)
app.include_router(admin_router)
