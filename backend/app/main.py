from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
import os

from app.api.audit import router as audit_router
from app.api.demo import router as demo_router


app = FastAPI(
    title="AgentShield",
    description="AI Agent Runtime Security System",
    version="1.0.0"
)


# CORS configuration
frontend_origins = os.getenv(
    "FRONTEND_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in frontend_origins
        if origin.strip()
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


# API routers
app.include_router(audit_router)
app.include_router(demo_router)


# Health check
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "AgentShield"
    }


# Frontend production build
PROJECT_ROOT = Path(__file__).resolve().parents[2]
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"

if FRONTEND_DIST.exists():

    app.mount(
        "/",
        StaticFiles(directory=str(FRONTEND_DIST), html=True),
        name="frontend"
    )

else:

    @app.get("/")
    def home():
        return {
            "project": "AgentShield",
            "status": "Running",
            "message": "AI Agent Runtime Security System is active."
        }