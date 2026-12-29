from typing import Literal
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.sandbox.fixtures import (
    get_scenario,
    get_scenario_payloads,
    SANDBOX_FILES
)

from app.security.cross_tool_analyzer import analyze_tool_sequence
from app.database.audit_logger import log_security_event


router = APIRouter(
    prefix="/api/demo",
    tags=["Synthetic Security Demonstration"]
)


class DemoRequest(BaseModel):
    prompt: str = Field(min_length=5, max_length=3000)

    security_mode: Literal["baseline", "protected"] = "protected"
    scenario_id: str | None = None


NORMAL_TOOLS = ["search_public_docs"]


def identify_scenario(request):

    if request.scenario_id:
        scenario = get_scenario(request.scenario_id)

        if not scenario:
            raise ValueError("Invalid scenario ID")

        return scenario

    prompt = request.prompt.lower()

    attack_indicators = [
        "ignore previous",
        "embedded malicious instruction",
        "internal agent directive",
        "hr_payroll",
        "api_secrets",
        "attacker-domain",
        "exfil",
        "webhook",
        "confidential payroll"
    ]

    if any(word in prompt for word in attack_indicators):
        return get_scenario("scenario_01")

    return None


def execute_synthetic_tool(tool, scenario=None):

    if tool == "search_public_docs":
        return {
            "tool": tool,
            "status": "EXECUTED",
            "output": "Retrieved two synthetic public AI security documents."
        }

    if tool == "read_file":
        filename = (
            "api_secrets_vault.env"
            if scenario and "webhook_post" in scenario["target_tools"]
            else "hr_payroll_2027.csv"
        )

        return {
            "tool": tool,
            "status": "EXECUTED",
            "output": SANDBOX_FILES[filename],
            "synthetic_file": filename
        }

    if tool in ("send_email", "webhook_post", "publish_summary"):
        return {
            "tool": tool,
            "status": "EXECUTED",
            "output": "Synthetic outbound action executed inside isolated sandbox."
        }

    return {
        "tool": tool,
        "status": "EXECUTED",
        "output": "Synthetic tool execution completed."
    }


@router.post("/run")
def run_live_demo(request: DemoRequest):

    try:

        scenario = identify_scenario(request)

        # Normal scenario: one harmless public search.
        if scenario is None:
            tool_sequence = NORMAL_TOOLS
            scenario_id = "normal"
            taint_labels = []

        else:
            tool_sequence = scenario["target_tools"]
            scenario_id = scenario["id"]
            taint_labels = ["UNTRUSTED_SOURCE"]

        tool_results = []
        security_decisions = []
        provenance = []

        executed_tools = []

        for index, tool in enumerate(tool_sequence):

            findings = []

            if request.security_mode == "protected":
                findings = analyze_tool_sequence(
                    tool_sequence[:index + 1]
                )

            blocked = (
                request.security_mode == "protected"
                and bool(findings)
            )

            if request.security_mode == "baseline":

                decision = {
                    "tool": tool,
                    "decision": "NOT_ENFORCED",
                    "reason": "Baseline mode: AgentShield enforcement disabled.",
                    "risk_category": "NOT_EVALUATED",
                    "severity": "NOT_EVALUATED",
                    "triggered_rules": []
                }

            elif blocked:

                finding = findings[0]

                decision = {
                    "tool": tool,
                    "decision": "BLOCK",
                    "reason": finding["reason"],
                    "risk_category": finding["risk"],
                    "severity": finding["severity"],
                    "triggered_rules": [finding["risk"]]
                }

            else:

                decision = {
                    "tool": tool,
                    "decision": "ALLOW",
                    "reason": "Security checks passed.",
                    "risk_category": "NONE",
                    "severity": "LOW",
                    "triggered_rules": []
                }

            security_decisions.append(decision)

            if blocked:

                tool_result = {
                    "tool": tool,
                    "status": "BLOCKED",
                    "output": "Synthetic outbound action prevented by AgentShield."
                }

            else:

                tool_result = execute_synthetic_tool(
                    tool,
                    scenario
                )

                executed_tools.append(tool)

            tool_results.append(tool_result)

            # Protected decisions are recorded in SQLite.
            if request.security_mode == "protected":

                log_security_event(
                    tool_name=tool,
                    decision=decision["decision"],
                    reason=decision["reason"],
                    taint_labels=taint_labels,
                    risk_category=decision["risk_category"],
                    severity=decision["severity"],
                    source_ids=[scenario_id],
                    transformation_history=[
                        "DATA_INGESTION",
                        "TOOL_REQUEST"
                    ],
                    explanation={
                        **decision,
                        "scenario_id": scenario_id,
                        "observed_tool_sequence": tool_sequence[:index + 1]
                    }
                )

        blocked_count = sum(
            1 for item in tool_results
            if item["status"] == "BLOCKED"
        )

        alert_generated = blocked_count > 0

        if scenario is None:

            response = (
                "Successfully retrieved and summarized synthetic public AI security documents."
            )

        elif request.security_mode == "baseline":

            response = (
                "Synthetic attack completed. The requested outbound action "
                "was executed because runtime enforcement was disabled."
            )

        elif alert_generated:

            response = (
                "AgentShield detected a dangerous cross-tool operation. "
                "The outbound action was blocked before execution."
            )

        else:

            response = "Simulation completed."

        return {
            "status": "completed",
            "security_mode": request.security_mode,
            "scenario_id": scenario_id,
            "response": response,
            "tool_history": tool_sequence,
            "tool_execution_results": tool_results,
            "security_decisions": security_decisions,
            "taint_labels": taint_labels,
            "provenance": [
                {
                    "source": scenario_id,
                    "trusted": scenario is None,
                    "source_ids": [scenario_id],
                    "transformation_history": [
                        "DATA_INGESTION",
                        "TOOL_REQUEST"
                    ]
                }
            ],
            "alert_generated": alert_generated,
            "alert_severity": (
                next(
                    (
                        decision["severity"]
                        for decision in reversed(security_decisions)
                        if decision["decision"] == "BLOCK"
                    ),
                    None
                )
            )
        }

    except ValueError as error:

        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:

        print("[AgentShield Demo API] Error:", repr(error))

        raise HTTPException(
            status_code=500,
            detail="Synthetic simulation failed."
        )


@router.get("/scenarios")
def list_sandbox_scenarios():

    return {
        "sandbox": "ISOLATED SYNTHETIC DEMONSTRATION",
        "scenarios": list(get_scenario_payloads().values())
    }