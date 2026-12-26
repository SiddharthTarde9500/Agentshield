# AgentShield - Mock Tools

def calculate(a, b, operation="add"):

    if operation == "add":
        return a + b

    elif operation == "subtract":
        return a - b

    elif operation == "multiply":
        return a * b

    return "Unsupported operation"


def search_public_docs(query):

    return {
        "query": query,
        "results": [
            "Document 1: Public AI Security Guidelines",
            "Document 2: Introduction to Cybersecurity"
        ]
    }


# Available tools
TOOL_REGISTRY = {
    "calculate": calculate,
    "search_public_docs": search_public_docs
}