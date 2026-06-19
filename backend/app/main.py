from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

# Suppress OpenBLAS warnings
os.environ['OPENBLAS_NUM_THREADS'] = '1'
os.environ['MKL_NUM_THREADS'] = '1'
os.environ['NUMEXPR_NUM_THREADS'] = '1'

from app.database import Base, engine

import app.models.user
import app.models.attendance

from app.routes.auth import router as auth_router
from app.routes.attendance import router as attendance_router

from app.routes.dashboard import (
    router as dashboard_router
)

from app.routes.manager import (
    router as manager_router
)
from app.routes.analytics import (
    router as analytics_router
)

from app.routes.admin import (
    router as admin_router
)




Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="WFH/WFO Attendance System"
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(attendance_router)
app.include_router(
    dashboard_router
)
app.include_router(
    manager_router
)
app.include_router(
    analytics_router
)

app.include_router(
    admin_router
)

@app.get("/")
def home():
    return {
        "message": "Backend Running",
        "status": "OK"
    }

@app.get("/health")
def health_check():
    try:
        from app.database import SessionLocal
        db = SessionLocal()
        db.execute("SELECT 1")
        db.close()
        return {
            "status": "healthy",
            "database": "connected",
            "cors": "enabled"
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "database": "disconnected",
            "error": str(e)
        }