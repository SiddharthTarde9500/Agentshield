# AgentShield - Tool Interception Engine

from app.security.policy_engine import evaluate_tool
from app.database.audit_logger import log_security_event


def intercept_tool_call(tool_name, arguments, taint_labels=None):

    print(f"\n[AgentShield] Intercepting: {tool_name}")

    # Step 1: Evaluate security policy
    decision = evaluate_tool(
        tool_name,
        taint_labels
    )

    # Step 2: Determine reason
    if decision == "BLOCK":
        reason = "Security policy violation"
    else:
        reason = "Security checks passed"

    # Step 3: Record security event
    try:

        event_id = log_security_event(
            tool_name=tool_name,
            decision=decision,
            reason=reason,
            taint_labels=taint_labels
        )

    except Exception as error:

        print(f"[AgentShield] Audit logging failed: {error}")

        # Fail closed if audit logging is unavailable
        return {
            "decision": "BLOCK",
            "tool": tool_name,
            "reason": "Security audit logging unavailable"
        }

    # Step 4: Return security decision
    return {
        "decision": decision,
        "tool": tool_name,
        "reason": reason,
        "event_id": event_id
    }