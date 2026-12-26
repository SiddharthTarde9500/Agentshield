from fastapi import FastAPI

from app.api.audit import router as audit_router


app = FastAPI(
    title="AgentShield",
    description="AI Agent Runtime Security System",
    version="1.0.0"
)


app.include_router(audit_router)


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