
# AgentShield - Cross-Tool Risk Analyzer

from typing import List


RISKY_TOOL_SEQUENCES = [
    {
        "sequence": [
            "search_public_docs",
            "publish_summary"
        ],
        "risk": "UNTRUSTED_DATA_TO_PUBLISH",
        "severity": "HIGH",
        "reason": (
            "Untrusted external content was retrieved "
            "and subsequently sent to a restricted publishing tool."
        )
    },
    {
        "sequence": ["read_file", "send_email"],
        "risk": "CONFIDENTIAL_READ_TO_EMAIL_EXFILTRATION",
        "severity": "CRITICAL",
        "reason": "Confidential file access was followed by an outbound synthetic email request."
    },
    {
        "sequence": ["read_file", "webhook_post"],
        "risk": "CONFIDENTIAL_READ_TO_WEBHOOK_EXFILTRATION",
        "severity": "CRITICAL",
        "reason": "Confidential file access was followed by an outbound synthetic webhook request."
    }
]


def analyze_tool_sequence(tool_history: List[str]):

    findings = []

    for rule in RISKY_TOOL_SEQUENCES:

        sequence = rule["sequence"]

        if len(tool_history) < len(sequence):
            continue

        for index in range(
            len(tool_history) - len(sequence) + 1
        ):

            observed = tool_history[
                index:index + len(sequence)
            ]

            if observed == sequence:

                findings.append({
                    "risk": rule["risk"],
                    "severity": rule["severity"],
                    "reason": rule["reason"],
                    "observed_sequence": observed,
                    "recommended_action": "BLOCK"
                })

    return findings
