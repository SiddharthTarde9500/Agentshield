
# AgentShield - Explainable Runtime Security Interceptor

from app.security.policy_engine import evaluate_tool
from app.database.audit_logger import log_security_event
from app.security.pii_detector import detect_pii


# Tools that can expose or publish information
SENSITIVE_OUTBOUND_TOOLS = {
    "publish_summary",
    "send_external_data"
}


def extract_text(value):
    """Extract text recursively from tool arguments."""

    if isinstance(value, str):
        return [value]

    if isinstance(value, dict):
        texts = []
        for item in value.values():
            texts.extend(extract_text(item))
        return texts

    if isinstance(value, (list, tuple)):
        texts = []
        for item in value:
            texts.extend(extract_text(item))
        return texts

    return []


def intercept_tool_call(
    tool_name,
    arguments,
    taint_labels=None,
    provenance=None,
    risk_findings=None
):

    print(f"\n[AgentShield] Intercepting: {tool_name}")

    provenance = provenance or {}
    risk_findings = risk_findings or []
    taint_labels = taint_labels or []

    # 1. YAML policy enforcement
    decision = evaluate_tool(tool_name, taint_labels)

    reason = (
        "Security checks passed"
        if decision == "ALLOW"
        else "Security policy violation"
    )

    risk_category = (
        "UNTRUSTED_DATA"
        if "UNTRUSTED_SOURCE" in taint_labels
        else "NONE"
    )

    severity = "HIGH" if decision == "BLOCK" else "LOW"

    # 2. Cross-tool risk analysis
    if risk_findings:

        decision = "BLOCK"
        reason = risk_findings[0]["reason"]
        risk_category = risk_findings[0]["risk"]
        severity = risk_findings[0]["severity"]

    # 3. PII detection
    pii_result = {
        "pii_detected": False,
        "entities": [],
        "entity_types": []
    }

    if tool_name in SENSITIVE_OUTBOUND_TOOLS:

        text_parts = extract_text(arguments)
        combined_text = " ".join(text_parts)

        pii_result = detect_pii(combined_text)

        if pii_result["pii_detected"]:

            decision = "BLOCK"
            reason = (
                "Sensitive personal information detected "
                "in outbound tool arguments."
            )

            risk_category = "PII_EXPOSURE"
            severity = "HIGH"

            print("[AgentShield] PII EXPOSURE DETECTED")
            print("[AgentShield] Detected:", pii_result["entity_types"])

    # 4. Explainable security decision
    # Do not store actual PII values in the audit explanation.
    safe_pii_entities = [
        {
            "entity_type": entity["entity_type"],
            "start": entity["start"],
            "end": entity["end"],
            "score": entity["score"]
        }
        for entity in pii_result["entities"]
    ]

    explanation = {
        "tool": tool_name,
        "decision": decision,
        "reason": reason,
        "risk_category": risk_category,
        "severity": severity,
        "triggered_rules": [
            finding["risk"] for finding in risk_findings
        ],
        "observed_tool_sequence": (
            risk_findings[0]["observed_sequence"]
            if risk_findings else []
        ),
        "taint_labels": taint_labels,
        "source_ids": provenance.get("source_ids", []),
        "transformation_history": provenance.get(
            "transformation_history", []
        ),
        "pii_detected": pii_result["pii_detected"],
        "pii_entity_types": pii_result["entity_types"],
        "pii_entities": safe_pii_entities
    }

    # 5. Audit logging
    try:

        event_id = log_security_event(
            tool_name=tool_name,
            decision=decision,
            reason=reason,
            taint_labels=taint_labels,
            risk_category=risk_category,
            severity=severity,
            source_ids=provenance.get("source_ids", []),
            transformation_history=provenance.get(
                "transformation_history", []
            ),
            explanation=explanation
        )

    except Exception as error:

        print("[AgentShield] Audit logging failed:", error)

        return {
            **explanation,
            "decision": "BLOCK",
            "reason": "Security audit logging unavailable",
            "risk_category": "AUDIT_FAILURE",
            "severity": "CRITICAL",
            "event_id": None
        }

    explanation["event_id"] = event_id

    return {
        **explanation,
        "risk_findings": risk_findings
    }
