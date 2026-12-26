from app.security.policy_engine import evaluate_tool


tools = [
    "calculate",
    "search_public_docs",
    "delete_database",
    "unknown_tool"
]

for tool in tools:

    decision = evaluate_tool(tool)

    print(f"Tool: {tool} | Decision: {decision}")