import os
from pathlib import Path
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


# ============================================================
# ENVIRONMENT CONFIGURATION
# ============================================================

BACKEND_DIR = Path(__file__).resolve().parents[1]

# Load backend/.env before importing application modules.
# Docker can supply these variables directly at runtime.
load_dotenv(BACKEND_DIR / ".env")


# ============================================================
# APPLICATION IMPORTS
# ============================================================

from app.routes.user_routes import router as user_router
from app.routes.crop_routes import router as crop_router
from app.routes.image_routes import router as image_router
from app.routes.detection import router as detection_router
from app.routes.alert_routes import router as alert_router
from app.routes.history_routes import router as history_router
from app.routes.dashboard_routes import router as dashboard_router

from app.database import (
    connect_to_mongodb,
    close_mongodb_connection,
)


# ============================================================
# APPLICATION LIFECYCLE
# ============================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    connect_to_mongodb()

    try:
        yield
    finally:
        close_mongodb_connection()


# ============================================================
# FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="Smart Crop Health and Pest Alert System API",
    version="1.0.0",
    lifespan=lifespan,
)


# ============================================================
# CORS CONFIGURATION
# ============================================================

frontend_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# ROUTE REGISTRATION
# ============================================================

app.include_router(user_router)
app.include_router(crop_router)
app.include_router(image_router)
app.include_router(detection_router)
app.include_router(alert_router)
app.include_router(history_router)
app.include_router(dashboard_router)


# ============================================================
# ROOT ENDPOINT
# ============================================================

@app.get("/")
def root():
    return {
        "message": "SCHPAS API is running"
    }
