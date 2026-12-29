from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from app.api.audit import router as audit_router
from app.api.demo import router as demo_router


app = FastAPI(
    title="AgentShield",
    description="AI Agent Runtime Security System",
    version="1.0.0"
)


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


app.include_router(audit_router)
app.include_router(demo_router)


@app.get("/")
def home():

    return {
        "project": "AgentShield",
        "status": "Running",
        "message": "AI Agent Runtime Security System is active."
    }


@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "service": "AgentShield Backend"
    }