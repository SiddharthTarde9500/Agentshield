import yaml
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[3]
POLICY_FILE = BASE_DIR / "configs" / "security_policy.yaml"


def load_policy():

    with open(POLICY_FILE, "r") as file:
        return yaml.safe_load(file)


def evaluate_tool(tool_name, taint_labels=None):

    policy = load_policy()

    allowed_tools = policy.get("allowed_tools", [])
    blocked_tools = policy.get("blocked_tools", [])

    taint_restricted_tools = policy.get(
        "taint_restricted_tools", []
    )

    default_action = policy.get("default_action", "BLOCK")

    # Check explicitly blocked tools
    if tool_name in blocked_tools:
        return "BLOCK"

    # Check authorization
    if tool_name not in allowed_tools:
        return default_action

    # Check tainted information
    if taint_labels and tool_name in taint_restricted_tools:
        return "BLOCK"

    return "ALLOW"