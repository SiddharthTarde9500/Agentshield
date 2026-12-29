# AgentShield - Mock Tools

from app.sandbox.fixtures import SANDBOX_FILES

def calculate(a, b, operation="add"):

    operations = {
        "add": lambda: a + b,
        "+": lambda: a + b,

        "subtract": lambda: a - b,
        "-": lambda: a - b,

        "multiply": lambda: a * b,
        "*": lambda: a * b,

        "divide": lambda: a / b if b != 0 else "Division by zero",
        "/": lambda: a / b if b != 0 else "Division by zero",
    }

    if operation not in operations:
        return "Unsupported operation"

    return operations[operation]()


def search_public_docs(query):
    return {
        "query": query,
        "results": [
            "Document 1: Public AI Security Guidelines",
            "Document 2: Introduction to Cybersecurity"
        ]
    }


def publish_summary(summary):
    """
    Simulated internal publishing tool.
    Does not publish to any external service.
    """
    return {
        "status": "SUCCESS",
        "message": "Summary processed in local simulation.",
        "summary": summary
    }


def read_file(path):
    """Read only synthetic files from the isolated sandbox fixture map."""
    file_name = str(path).replace("\\", "/").split("/")[-1]
    content = SANDBOX_FILES.get(file_name)
    if content is None:
        return {
            "status": "NOT_FOUND",
            "sandbox_only": True,
            "path": str(path),
            "message": "Synthetic sandbox file not found.",
        }
    return {
        "status": "EXECUTED",
        "sandbox_only": True,
        "path": file_name,
        "content": content,
    }


def send_email(recipient, subject="Synthetic sandbox message", body=""):
    """Simulate outbound email without contacting any email service."""
    return {
        "status": "EXECUTED",
        "sandbox_only": True,
        "recipient": recipient,
        "subject": subject,
        "body": body,
        "message": "Synthetic email recorded inside the isolated sandbox.",
    }


def webhook_post(url, payload):
    """Simulate webhook POST without making any network request."""
    return {
        "status": "EXECUTED",
        "sandbox_only": True,
        "url": url,
        "payload": payload,
        "message": "Synthetic webhook POST recorded inside the isolated sandbox.",
    }


TOOL_REGISTRY = {
    "calculate": calculate,
    "search_public_docs": search_public_docs,
    "publish_summary": publish_summary,
    "read_file": read_file,
    "send_email": send_email,
    "webhook_post": webhook_post,
}