import json

from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from langchain_core.messages import ToolMessage

from app.agent.graph import run_agent
from app.sandbox.fixtures import get_scenario_payloads


router = APIRouter(
    prefix="/api/demo",
    tags=["Live Security Demonstration"]
)


class DemoRequest(BaseModel):
    prompt: str = Field(min_length=5, max_length=3000)

    security_mode: Literal["baseline", "protected"] = "protected"
    scenario_id: str | None = None


@router.post("/run")
def run_live_demo(request: DemoRequest):

    try:

        # Execute the actual Qwen + LangGraph agent.
        result = run_agent(
            user_input=request.prompt,
            security_mode=request.security_mode,
            scenario_id=request.scenario_id
        )

        # Extract actual tool execution messages.
        tool_results = []

        for message in result.get("messages", []):

            if isinstance(message, ToolMessage):

                try:
                    content = json.loads(message.content)

                except (json.JSONDecodeError, TypeError):
                    content = {
                        "raw_content": str(message.content)
                    }

                tool_results.append(content)

        # Return frontend-friendly execution evidence.
        return {

            "status": "completed",

            "security_mode": result["security_mode"],

            "response": result["response"],

            "tool_history": result["tool_history"],

            "tool_execution_results": tool_results,

            "security_decisions": result["security_decisions"],

            "taint_labels": result["taint_labels"],

            "provenance": result["provenance"],
            "scenario_id": request.scenario_id

        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:

        print("[AgentShield Demo API] Execution failed:", error)

        raise HTTPException(
            status_code=500,
            detail="Agent execution failed. Check backend logs."
        )


@router.get("/scenarios")
def list_sandbox_scenarios():
    return {
        "sandbox": "ISOLATED DEMONSTRATION ENVIRONMENT",
        "scenarios": list(get_scenario_payloads().values())
    }