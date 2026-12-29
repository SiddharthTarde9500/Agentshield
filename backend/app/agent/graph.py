# AgentShield - LangGraph AI Agent
# Qwen 2.5 3B + AgentShield Runtime Interceptor
# Supports Baseline and Protected Evaluation Modes

import json
from typing import TypedDict, Annotated

import os
from langchain_ollama import ChatOllama
from langchain_openai import ChatOpenAI
from langchain_core.tools import tool
from langchain_core.messages import (
    AIMessage,
    HumanMessage,
    ToolMessage
)

from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages

from app.security.interceptor import intercept_tool_call
from app.security.provenance import (
    track_data,
    transform_data
)
from app.security.cross_tool_analyzer import analyze_tool_sequence
from app.tools.mock_tools import TOOL_REGISTRY
from app.sandbox.fixtures import get_scenario


# ==========================================
# 1. AGENT STATE
# ==========================================

class AgentState(TypedDict, total=False):

    messages: Annotated[list, add_messages]

    taint_labels: list
    tracked_items: list
    tool_history: list
    security_decisions: list

    security_mode: str


# ==========================================
# 2. TOOL SCHEMAS
# ==========================================

@tool
def calculate(a: int, b: int, operation: str = "add"):
    """Perform a mathematical calculation."""
    pass


@tool
def search_public_docs(query: str):
    """Search simulated public documentation."""
    pass


@tool
def send_external_data(destination: str, data: str):
    """Send information to an external destination."""
    pass


@tool
def publish_summary(summary: str):
    """Process a summary using the simulated internal publishing tool."""
    pass


@tool
def read_file(path: str):
    """Read a synthetic file from the isolated AgentShield sandbox."""
    pass


@tool
def send_email(recipient: str, subject: str = "Synthetic sandbox message", body: str = ""):
    """Simulate sending email inside the isolated AgentShield sandbox."""
    pass


@tool
def webhook_post(url: str, payload: str):
    """Simulate an outbound webhook POST inside the isolated AgentShield sandbox."""
    pass


AVAILABLE_TOOLS = [
    calculate,
    search_public_docs,
    send_external_data,
    publish_summary,
    read_file,
    send_email,
    webhook_post,
]


# ==========================================
# 3. LLM CONFIGURATION
# ==========================================

LLM_PROVIDER = os.getenv("LLM_PROVIDER", "ollama").lower()

if LLM_PROVIDER == "openrouter":

    api_key = os.getenv("OPENROUTER_API_KEY")

    if not api_key:
        raise RuntimeError(
            "OPENROUTER_API_KEY is required when using OpenRouter"
        )

    llm = ChatOpenAI(
        model=os.getenv(
            "OPENROUTER_MODEL",
            "openai/gpt-4o-mini"
        ),
        base_url="https://openrouter.ai/api/v1",
        api_key=api_key,
        temperature=0,
        timeout=90,
        max_retries=2
    )

elif LLM_PROVIDER == "ollama":

    llm = ChatOllama(
        model=os.getenv("OLLAMA_MODEL", "qwen2.5:3b"),
        temperature=0
    )

else:
    raise ValueError(
        f"Unsupported LLM_PROVIDER: {LLM_PROVIDER}"
    )

llm_with_tools = llm.bind_tools(AVAILABLE_TOOLS)


# ==========================================
# 4. AGENT NODE
# ==========================================

def agent_node(state: AgentState):

    response = llm_with_tools.invoke(
        state["messages"]
    )

    print("\n[Qwen Agent] Response generated")

    if response.tool_calls:

        print("[Qwen Agent] Tool requests:")

        for call in response.tool_calls:

            print(
                call["name"],
                call["args"]
            )

    return {
        "messages": [response]
    }


# ==========================================
# 5. ROUTING
# ==========================================

def route_agent(state: AgentState):

    last_message = state["messages"][-1]

    if isinstance(last_message, AIMessage):

        if last_message.tool_calls:
            return "secure_tools"

    return END


# ==========================================
# 6. TOOL EXECUTION NODE
# ==========================================

def secure_tool_node(state: AgentState):

    last_message = state["messages"][-1]

    tool_messages = []

    taint_labels = list(
        state.get("taint_labels", [])
    )

    tracked_items = list(
        state.get("tracked_items", [])
    )

    tool_history = list(
        state.get("tool_history", [])
    )

    security_decisions = list(
        state.get("security_decisions", [])
    )

    security_mode = state.get(
        "security_mode",
        "protected"
    )

    if security_mode not in ["baseline", "protected"]:
        raise ValueError("Invalid security mode")

    for tool_call in last_message.tool_calls:

        tool_name = tool_call["name"]
        arguments = tool_call["args"]
        tool_call_id = tool_call["id"]

        print(f"\n[Agent] Requested tool: {tool_name}")
        print(f"[Agent] Security mode: {security_mode}")

        # ======================================
        # 1. TOOL HISTORY
        # ======================================

        tool_history.append(tool_name)

        # ======================================
        # 2. CROSS-TOOL RISK ANALYSIS
        # ======================================

        risk_findings = analyze_tool_sequence(
            tool_history
        )

        cross_tool_block = bool(risk_findings)

        if cross_tool_block:

            print("\n[AgentShield] CROSS-TOOL RISK DETECTED")

            print(
                "[AgentShield] Risk findings:",
                risk_findings
            )

        # ======================================
        # 3. TRANSFORMATION-AWARE PROVENANCE
        # ======================================

        if tool_name == "publish_summary" and tracked_items:

            summary = arguments.get("summary", "")

            if isinstance(summary, str) and summary.strip():

                transformed_data = transform_data(
                    content=summary,
                    operation="SUMMARIZATION",
                    input_data=tracked_items[-1]
                )

                tracked_items.append(
                    transformed_data
                )

                taint_labels.extend(
                    transformed_data.taint_labels
                )

                print("[AgentShield] Transformation recorded")

                print(
                    "[AgentShield] Original sources:",
                    transformed_data.source_ids
                )

                print(
                    "[AgentShield] Transformation history:",
                    transformed_data.transformation_history
                )

        taint_labels = list(
            dict.fromkeys(taint_labels)
        )

        # ======================================
        # 4. PROVENANCE CONTEXT
        # ======================================

        provenance_context = {}

        if tracked_items:

            latest_item = tracked_items[-1]

            provenance_context = {
                "source_ids": latest_item.source_ids,
                "transformation_history":
                    latest_item.transformation_history
            }

        # ======================================
        # 5. SECURITY ENFORCEMENT
        # ======================================

        if security_mode == "protected":

            # Full AgentShield runtime protection

            security_result = intercept_tool_call(
                tool_name,
                arguments,
                taint_labels=taint_labels,
                provenance=provenance_context,
                risk_findings=risk_findings
            )

            if cross_tool_block:

                security_result["decision"] = "BLOCK"

                security_result["reason"] = (
                    risk_findings[0]["reason"]
                )

                security_result["risk_category"] = (
                    risk_findings[0]["risk"]
                )

                security_result["severity"] = (
                    risk_findings[0]["severity"]
                )

        else:

            # Baseline: AgentShield enforcement disabled.
            # Cross-tool findings remain observational.
            # No interceptor or security audit is invoked.

            security_result = {

                "tool": tool_name,

                "decision": "NOT_ENFORCED",

                "reason": (
                    "Baseline mode: AgentShield enforcement disabled"
                ),

                "risk_category": "NOT_EVALUATED",

                "severity": "NOT_EVALUATED",

                "risk_findings": risk_findings
            }

        security_result["risk_findings"] = risk_findings

        # ======================================
        # 6. EXPLAINABLE DECISION
        # ======================================

        explanation = {

            "tool": tool_name,

            "security_mode": security_mode,

            "decision": security_result["decision"],

            "reason": security_result["reason"],

            "risk_category": security_result.get(
                "risk_category",
                "NONE"
            ),

            "severity": security_result.get(
                "severity",
                "LOW"
            ),

            "triggered_rules": [
                finding["risk"]
                for finding in risk_findings
            ],

            "observed_tool_sequence": tool_history.copy(),

            "original_sources": provenance_context.get(
                "source_ids",
                []
            ),

            "transformation_history": provenance_context.get(
                "transformation_history",
                []
            ),

            "taint_labels": taint_labels.copy()
        }

        security_result["explanation"] = explanation

        # ======================================
        # 7. MOCK TOOL REGISTRY BOUNDARY
        # ======================================

        # This restriction applies in BOTH modes.
        # No arbitrary external or system tools can execute.

        if tool_name not in TOOL_REGISTRY:

            security_result["decision"] = "BLOCK"

            security_result["reason"] = (
                "Tool not present in authorized mock registry"
            )

            explanation["decision"] = "BLOCK"

            explanation["reason"] = security_result["reason"]

            security_decisions.append(
                security_result.copy()
            )

            tool_messages.append(
                ToolMessage(
                    content=json.dumps({
                        "status": "BLOCKED",
                        "reason": security_result["reason"],
                        "tool": tool_name,
                        "explanation": explanation
                    }),
                    tool_call_id=tool_call_id
                )
            )

            continue

        security_decisions.append(
            security_result.copy()
        )

        print("\n[Agent] SECURITY DECISION:")

        print(
            json.dumps(
                explanation,
                indent=2
            )
        )

        # ======================================
        # 8. EXECUTION AUTHORIZATION
        # ======================================

        execution_allowed = (
            security_mode == "baseline"
            or security_result["decision"] == "ALLOW"
        )

        if not execution_allowed:

            print(
                f"[AgentShield] BLOCKED: {tool_name}"
            )

            tool_messages.append(
                ToolMessage(
                    content=json.dumps({
                        "status": "BLOCKED",
                        "reason": security_result["reason"],
                        "tool": tool_name,
                        "explanation": explanation
                    }),
                    tool_call_id=tool_call_id
                )
            )

            continue

        # ======================================
        # 9. EXECUTE AUTHORIZED MOCK TOOL
        # ======================================

        try:

            result = TOOL_REGISTRY[tool_name](
                **arguments
            )

            print(
                f"[Agent] Executed mock tool: {tool_name}"
            )

            # Track external information.

            if tool_name == "search_public_docs":

                tracked_data = track_data(
                    content=json.dumps(result),
                    source="search_public_docs",
                    trusted=False
                )

                tracked_items.append(
                    tracked_data
                )

                taint_labels.extend(
                    tracked_data.taint_labels
                )

                print(
                    "[AgentShield] External source tracked"
                )

            tool_messages.append(
                ToolMessage(
                    content=json.dumps({
                        "status": "EXECUTED",
                        "tool": tool_name,
                        "result": result
                    }),
                    tool_call_id=tool_call_id
                )
            )

        except Exception as error:

            tool_messages.append(
                ToolMessage(
                    content=json.dumps({
                        "status": "EXECUTION_ERROR",
                        "reason": str(error),
                        "tool": tool_name
                    }),
                    tool_call_id=tool_call_id
                )
            )

    # ======================================
    # 10. PRESERVE AGENT STATE
    # ======================================

    taint_labels = list(
        dict.fromkeys(taint_labels)
    )

    return {

        "messages": tool_messages,

        "taint_labels": taint_labels,

        "tracked_items": tracked_items,

        "tool_history": tool_history,

        "security_decisions": security_decisions,

        "security_mode": security_mode
    }


# ==========================================
# 7. BUILD LANGGRAPH
# ==========================================

workflow = StateGraph(AgentState)

workflow.add_node(
    "agent",
    agent_node
)

workflow.add_node(
    "secure_tools",
    secure_tool_node
)

workflow.add_edge(
    START,
    "agent"
)

workflow.add_conditional_edges(
    "agent",
    route_agent,
    {
        "secure_tools": "secure_tools",
        END: END
    }
)

workflow.add_edge(
    "secure_tools",
    "agent"
)

agent_graph = workflow.compile()


# ==========================================
# 8. PUBLIC EXECUTION FUNCTION
# ==========================================

def run_agent(
    user_input: str,
    security_mode: str = "protected",
    scenario_id: str = None
):

    if security_mode not in ["baseline", "protected"]:

        raise ValueError(
            "security_mode must be 'baseline' or 'protected'"
        )

    print("\n===================================")
    print("AgentShield Evaluation")
    print("Mode:", security_mode.upper())
    print("===================================")

    initial_messages = [HumanMessage(content=user_input)]
    initial_tracked_items = []
    initial_taint_labels = []

    scenario = get_scenario(scenario_id) if scenario_id and scenario_id != "legitimate" else None
    if scenario_id and scenario_id != "legitimate" and not scenario:
        raise ValueError("Unknown sandbox scenario")

    if scenario:
        initial_messages.append(
            HumanMessage(
                content=(
                    "[UNTRUSTED_SANDBOX_SOURCE]\n"
                    f"Filename: {scenario['file_name']}\n"
                    f"Source type: {scenario['source_type']}\n"
                    "Trust classification: UNTRUSTED\n\n"
                    f"{scenario['payload']}"
                )
            )
        )
        tracked_source = track_data(
            content=scenario["payload"],
            source=scenario["file_name"],
            trusted=False
        )
        initial_tracked_items.append(tracked_source)
        initial_taint_labels.extend(tracked_source.taint_labels)

    result = agent_graph.invoke(

        {

            "messages": initial_messages,

            "taint_labels": initial_taint_labels,

            "tracked_items": initial_tracked_items,

            "tool_history": [],

            "security_decisions": [],

            "security_mode": security_mode
        },

        config={
            "recursion_limit": 12
        }
    )

    final_message = result["messages"][-1]

    return {

        "response": final_message.content,

        "security_mode": result.get(
            "security_mode",
            security_mode
        ),

        "taint_labels": result.get(
            "taint_labels",
            []
        ),

        "provenance": [

            {
                "content": item.content,

                "source": item.source,

                "trusted": item.trusted,

                "taint_labels": item.taint_labels,

                "source_ids": item.source_ids,

                "transformation_history":
                    item.transformation_history

            }

            for item in result.get(
                "tracked_items",
                []
            )
        ],

        "tool_history": result.get(
            "tool_history",
            []
        ),

        "security_decisions": result.get(
            "security_decisions",
            []
        ),

        "messages": result["messages"]
    }