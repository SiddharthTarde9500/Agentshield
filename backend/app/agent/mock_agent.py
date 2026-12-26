# AgentShield - Mock AI Agent

from app.security.interceptor import intercept_tool_call
from app.tools.mock_tools import TOOL_REGISTRY


def execute_agent_tool(tool_name, arguments):

    print(f"\n[AI Agent] Requesting tool: {tool_name}")

    # Step 1: Intercept the tool request
    security_result = intercept_tool_call(
        tool_name,
        arguments
    )

    print("[AgentShield]", security_result)

    # Step 2: Check security decision
    if security_result["decision"] == "BLOCK":

        print("[AgentShield] Execution blocked!")

        return security_result

    # Step 3: Execute authorized tool
    tool_function = TOOL_REGISTRY[tool_name]

    result = tool_function(**arguments)

    print("[AI Agent] Tool executed successfully!")

    return {
        "decision": "ALLOW",
        "tool": tool_name,
        "result": result
    }