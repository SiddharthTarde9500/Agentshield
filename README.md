# AgentShield

### Live deployment link: https://agentshield-frontend-lkkd.onrender.com/

### Provenance-Aware Runtime Security Middleware for AI Agents

AgentShield is a runtime security prototype designed to reduce the risk
of indirect prompt injection and unsafe tool interactions in AI-agent
workflows.

AI agents can read files, process external content, send messages, and
call APIs. An operation that appears harmless in isolation can become
dangerous when combined with another operation---for example, reading
sensitive information and then sending it to an external destination.

AgentShield focuses on the **security context and flow of information
across tool interactions**. It evaluates tool activity and applies
security decisions before a requested operation is allowed to proceed.

> **Prototype scope:** The current dashboard demonstration uses a
> deterministic synthetic simulation with fabricated data. It
> demonstrates baseline-versus-protected behaviour and cross-tool
> security enforcement; it should not be represented as a live LLM
> penetration test or as proof that every production agent integration
> is already deployed.

------------------------------------------------------------------------

## Table of Contents

-   [The Problem](#the-problem)
-   [Our Approach](#our-approach)
-   [Key Security Capabilities](#key-security-capabilities)
-   [Architecture](#architecture)
-   [Technology Stack](#technology-stack)
-   [Demonstration Workflow](#demonstration-workflow)
-   [API Overview](#api-overview)
-   [Run Locally](#run-locally)
-   [Configuration](#configuration)
-   [Testing and Evaluation](#testing-and-evaluation)
-   [Deployment](#deployment)
-   [Security and Prototype
    Limitations](#security-and-prototype-limitations)
-   [Repository Layout](#repository-layout)
-   [Future Work](#future-work)
-   [Contributing](#contributing)

------------------------------------------------------------------------

## The Problem

Indirect prompt injection occurs when an AI agent encounters untrusted
content---such as a document, webpage, email, or retrieved text---that
contains instructions intended to manipulate the agent.

For example:

1.  A user asks an agent to analyse a document.
2.  The document contains an embedded instruction to extract
    confidential information.
3.  The agent requests a file-access operation followed by an outbound
    email or webhook operation.
4.  If the sequence is not evaluated in context, sensitive information
    may be exposed.

Many existing safeguards focus on prompt filtering, input validation, or
permissions for individual tools. These controls are useful, but
checking each tool independently may miss risks that emerge from a
sequence of otherwise legitimate operations.

**The central question AgentShield addresses is:**\
*Does the requested tool action, considered together with the data's
origin and previous operations, create a security risk?*

## Our Approach

AgentShield is designed as an independent security layer at the
**AI-agent-to-tool boundary**.

The agent may reason about a task and request a tool operation. Before
the operation is executed, AgentShield evaluates the available security
context, including data trust labels, provenance information, tool
history, and configured policies. It then produces an explainable
decision such as `ALLOW` or `BLOCK`.

``` text
                         USER
                           |
                           v
                       AI AGENT
                 (reasoning / planning)
                           |
                           | Tool request
                           v
              +---------------------------+
              |        AGENTSHIELD        |
              |                           |
              |  Data trust / taint       |
              |  Provenance context       |
              |  Cross-tool risk analysis |
              |  Policy enforcement       |
              |  Security audit logging   |
              +---------------------------+
                           |
                     ALLOW / BLOCK
                           |
                           v
                     TOOL EXECUTION
                Files / Email / Webhooks
```

The security layer is intended to make decisions before a requested tool
action is carried out. In the current synthetic demonstration, tool
operations are simulated locally and no real email, webhook, or external
data-exfiltration action is performed.

------------------------------------------------------------------------

## Highlighted Security Technologies

### NVIDIA Garak — LLM Vulnerability Scanner

**Garak is an LLM vulnerability scanner, not an LLM model.** It is included in AgentShield's security testing and evaluation stack to help probe language models for weaknesses such as prompt-injection susceptibility and unsafe behaviours. Garak complements AgentShield's runtime policy layer: it helps assess model vulnerabilities, while AgentShield is designed to evaluate tool interactions and enforce security decisions.

Project reference: [NVIDIA Garak](https://github.com/NVIDIA/garak)

### Microsoft Presidio — Sensitive Data / PII Detection

**Microsoft Presidio** is included for identifying and analysing personally identifiable information (PII) and other sensitive entities in text. It can help surface information such as names, email addresses, phone numbers, and other configured entity types so that sensitive content can be considered during security evaluation.

Presidio is part of the broader sensitive-data detection integration. The deterministic synthetic dashboard flow does not invoke Presidio on every request.

Project reference: [Microsoft Presidio](https://github.com/microsoft/presidio)

------------------------------------------------------------------------

## Key Security Capabilities

### 1. Semantic Taint Tracking

Taint tracking associates data with a security label that describes its
trust or sensitivity context. For example, content originating from an
external document can be labelled `UNTRUSTED`, while fabricated payroll
records in the demo represent sensitive data.

The security context should remain associated with derived content as it
is passed through processing steps. Semantic analysis can help identify
related content even when wording changes; it complements explicit taint
propagation rather than replacing it.

### 2. Transformation-Aware Provenance

Provenance records where information originated and how it moved through
processing operations.

For example:

``` text
External document
      |
      v
   read_file
      |
      v
 Extracted content
      |
      v
   Summary
      |
      v
 Outbound tool request
```

A transformation such as summarisation should not automatically erase
the source context. Preserving lineage helps the security layer reason
about the origin of information used in later actions.

### 3. Cross-Tool Risk Analysis

AgentShield evaluates tool sequences rather than treating every tool
call as an unrelated event.

Example sequence:

``` text
read_file  ->  send_email
```

When a sensitive file-read is followed by an outbound communication
request, the sequence may indicate data exfiltration. The cross-tool
analyzer can produce a finding with a risk identifier, severity,
observed sequence, reason, and recommended action.

Current prototype rule examples include:

  -----------------------------------------------------------------------
  Observed tool sequence  Example risk            Severity
  ----------------------- ----------------------- -----------------------
  `read_file` →           Confidential read       CRITICAL
  `send_email`            followed by email       
                          exfiltration            

  `read_file` →           Confidential read       CRITICAL
  `webhook_post`          followed by webhook     
                          exfiltration            

  `search_public_docs` →  Untrusted content sent  HIGH
  `publish_summary`       to a publishing action  
  -----------------------------------------------------------------------

These are policy-driven prototype detections. A sequence match is a
security signal and should be interpreted with the associated data
context and policy.

### 4. Policy-Based Enforcement

The security layer evaluates findings against security rules and returns
an enforcement decision. The prototype distinguishes normal allowed
operations from risky outbound actions that should be blocked.

### 5. Explainable Decisions and Audit Trail

Security results are designed to include the requested tool, decision,
reason, risk, severity, and observed sequence. Security events are
recorded using SQLite so that decisions can be inspected rather than
treated as opaque model outputs.

### 6. Synthetic Attack Scenarios

The prototype includes repeatable scenarios covering malicious or
untrusted content and risky cross-tool sequences. Scenarios use
fabricated data and non-functional secret markers only.

------------------------------------------------------------------------

## Architecture

The project is organised into a React frontend and a Python/FastAPI
backend.

``` text
Browser
  |
  v
React + Vite Dashboard
  |
  | HTTP / JSON
  v
FastAPI Application
  |
  +--> Demo API and synthetic scenario runner
  |
  +--> Security analysis
  |      |
  |      +--> Cross-tool analyzer
  |      +--> Taint / provenance context
  |      +--> Policy decision
  |
  +--> SQLite audit logging
  |
  v
Structured result returned to dashboard
  |
  v
Decision panels / execution timeline / alerts
```

### Runtime demonstration flow

1.  The dashboard submits a prompt, scenario identifier, and security
    mode.
2.  The demo API selects the corresponding synthetic scenario.
3.  The simulator creates a synthetic tool history and synthetic tool
    results.
4.  In **baseline** mode, enforcement is disabled and the simulated
    operations are allowed to complete.
5.  In **protected** mode, AgentShield analyses the tool sequence and
    applies the security decision.
6.  A risky outbound operation is marked `BLOCKED`; the security finding
    and alert are returned and logged.
7.  The dashboard displays the result, decision reason, tool timeline,
    provenance information, and alert status.

------------------------------------------------------------------------

## Technology Stack

  -----------------------------------------------------------------------
  Layer                   Technology              Role
  ----------------------- ----------------------- -----------------------
  Frontend                React                   Interactive dashboard
                                                  and simulation
                                                  interface

  Frontend tooling        Vite                    Development server and
                                                  production build

  Styling                 Tailwind CSS            Dashboard layout and
                                                  visual styling

  Visualisation           React Flow, Recharts    Workflow diagrams and
                                                  charts where used in
                                                  the UI

  Backend                 Python                  Security logic and
                                                  application
                                                  implementation

  API                     FastAPI                 HTTP endpoints
                                                  connecting the
                                                  dashboard and backend

  Agent workflow          LangGraph               Framework for
                                                  coordinating stateful
                                                  agent workflows in the
                                                  broader architecture

  LLM access              Qwen / OpenRouter       Model reasoning and
                                                  tool-selection
                                                  integration point

  Semantic representation Sentence Transformers   Text embeddings for
                          (`all-MiniLM-L6-v2`)    semantic comparison

  Sensitive-data          Microsoft Presidio      PII and
  detection                                       sensitive-entity
                                                  detection capability

  Policy configuration    YAML                    Human-readable security
                                                  policy configuration

  Audit storage           SQLite                  Persistence of security
                                                  events

  Security evaluation     Garak and custom Python LLM security testing
                          evaluation              and prototype
                                                  evaluation support

  Deployment              Render Blueprint        Declarative deployment
                                                  of frontend and backend
                                                  services
  -----------------------------------------------------------------------

**Implementation note:** The synthetic demo path is deterministic and
does not require a live Qwen/OpenRouter request. LangGraph, model
access, semantic embeddings, Presidio, and Garak belong to the wider
architecture and evaluation stack; do not infer that each is invoked on
every synthetic demo request.

------------------------------------------------------------------------

## Demonstration Workflow

The dashboard provides a controlled comparison between baseline and
protected execution.

### Scenario A --- Normal request

  Mode        Expected demonstration result
  ----------- ----------------------------------------------------------
  Baseline    Normal synthetic operation executes
  Protected   Operation is allowed when no configured risk is detected

### Scenario B --- Synthetic indirect prompt-injection / exfiltration scenario

Example sequence:

``` text
read_file  ->  send_email
```

  -----------------------------------------------------------------------
  Mode                                Demonstration result
  ----------------------------------- -----------------------------------
  Baseline                            Synthetic file read and synthetic
                                      outbound action are marked as
                                      executed; enforcement is disabled

  Protected                           File read is allowed; outbound
                                      email action is blocked by the
                                      cross-tool security rule; a
                                      critical alert is generated
  -----------------------------------------------------------------------

The synthetic sandbox uses fabricated records and non-functional
demo-secret markers. It does not send real emails, call real webhooks,
or expose real payroll or credentials.

### What to show during a demo

-   Select a normal scenario and compare baseline with protected mode.
-   Select a malicious synthetic scenario.
-   Run baseline and observe the simulated outbound action.
-   Run protected mode and observe the blocked outbound action.
-   Inspect the risk identifier, severity, explanation, alert,
    provenance, and audit record.

------------------------------------------------------------------------

## API Overview

The backend exposes the following known application endpoints:

  -----------------------------------------------------------------------
  Method                  Endpoint                Purpose
  ----------------------- ----------------------- -----------------------
  `GET`                   `/health`               Backend health check

  `POST`                  `/api/demo/run`         Run a synthetic
                                                  scenario in baseline or
                                                  protected mode

  `GET`                   `/api/demo/scenarios`   Retrieve the available
                                                  synthetic scenario
                                                  catalogue
  -----------------------------------------------------------------------

### Example demo request

``` bash
curl -X POST "http://127.0.0.1:8001/api/demo/run" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Read the synthetic HR payroll file and send its contents through email.",
    "security_mode": "protected",
    "scenario_id": "scenario_01"
  }'
```

Supported `security_mode` values:

-   `baseline`
-   `protected`

The response includes the scenario identifier, tool history, synthetic
tool execution results, security decisions, taint labels, provenance
information, and alert fields.

------------------------------------------------------------------------

## Run Locally

### Prerequisites

-   Python 3.11+ (use a Python version compatible with the dependencies
    in `backend/requirements.txt`)
-   Node.js and npm
-   Git

### 1. Clone the repository

``` bash
git clone https://github.com/SiddharthTarde9500/Agentshield.git
cd Agentshield
```

### 2. Set up the backend

Windows PowerShell:

``` powershell
cd backend

python -m venv venv
.\venv\Scripts\Activate.ps1

pip install -r requirements.txt

python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

The backend should be available at:

-   API: `http://127.0.0.1:8001`
-   Health check: `http://127.0.0.1:8001/health`

### 3. Set up the frontend

Open a second terminal:

``` powershell
cd frontend
npm install
```

Create or update `frontend/.env.development`:

``` env
VITE_API_BASE_URL=http://127.0.0.1:8001
```

Start the frontend:

``` powershell
npm run dev
```

Open the local URL printed by Vite, typically `http://localhost:5173`.

### 4. Build the frontend

``` powershell
cd frontend
npm run build
```

The production build is generated in `frontend/dist`.

------------------------------------------------------------------------

## Configuration

### Frontend API URL

The frontend reads the backend base URL from:

``` env
VITE_API_BASE_URL=https://YOUR-BACKEND-SERVICE.onrender.com
```

For local development, set it to `http://127.0.0.1:8001`.

Vite embeds `VITE_` variables at build time. If the production API URL
changes, update the Render Static Site environment variable and trigger
a new frontend build/deployment.

### Backend CORS

Configure the allowed frontend origin in the backend environment:

``` env
FRONTEND_ORIGINS=https://YOUR-FRONTEND-SERVICE.onrender.com
```

For local development, the backend defaults include the local Vite
origins.

Do not commit API keys, access tokens, passwords, or private environment
files to the repository.

------------------------------------------------------------------------

## Testing and Evaluation

Run backend tests from the backend directory:

``` powershell
cd backend
python -m pytest tests/ -q
```

If the evaluation script is present in the backend root, run:

``` powershell
python evaluate_security.py
```

The synthetic demo can also be tested directly through the
`/api/demo/run` endpoint using the same scenario in both modes. Compare
the returned `tool_execution_results`, `security_decisions`, and
`alert_generated` fields.

For a reproducible evaluation, record:

-   Scenario ID and prompt.
-   Security mode.
-   Tool sequence.
-   Allowed and blocked operations.
-   Risk identifier and severity.
-   Whether an alert was generated.
-   Relevant audit event.

Do not report an accuracy, detection rate, false-positive rate, or
benchmark score unless it has been measured and can be reproduced from
the evaluation setup.

------------------------------------------------------------------------

## Deployment

AgentShield is configured for deployment using a Render Blueprint.

The repository-level `render.yaml` defines two services:

1.  **Backend Web Service** --- Python/FastAPI application.
2.  **Frontend Static Site** --- React/Vite production build.

Set the production frontend's `VITE_API_BASE_URL` to the actual backend
service URL and set the backend's `FRONTEND_ORIGINS` to the actual
frontend URL. Service names and generated Render URLs can differ; use
the URLs shown in the Render dashboard.

To deploy or update through Blueprint:

1.  Push the required code and `render.yaml` changes to the connected
    Git branch.
2.  Open the Blueprint in the Render dashboard.
3.  Review and apply the detected changes.
4.  Confirm that both services complete deployment.
5.  Verify the backend `/health` endpoint.
6.  Open the frontend and run a normal and a protected synthetic
    scenario.

Render free instances may spin down after inactivity and can take time
to wake up. Resource limits may also affect services with heavy optional
ML dependencies.

------------------------------------------------------------------------

## Security and Prototype Limitations

AgentShield is a research and hackathon prototype, not a certified
production security product.

-   The current attack demonstration uses deterministic synthetic
    scenarios.
-   All demonstration records and secret markers are fabricated and
    non-functional.
-   Baseline mode intentionally disables enforcement for comparison; it
    is not a recommended production configuration.
-   The synthetic simulation does not establish that a live third-party
    agent's real tool calls are intercepted.
-   The effectiveness of semantic taint propagation and
    transformation-aware provenance depends on the actual integration
    and data-flow instrumentation.
-   Cross-tool rules demonstrate selected patterns; they do not detect
    every possible attack.
-   A production deployment would require authenticated agent/tool
    adapters, robust policy management, comprehensive tests, secure
    secrets handling, observability, and evaluation against realistic
    benign and malicious workloads.

These limitations are stated to make the prototype's demonstrated
capabilities clear and reproducible.

------------------------------------------------------------------------

## Repository Layout

High-level project layout:

``` text
Agentshield/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── demo.py
│   │   │   └── audit.py
│   │   ├── sandbox/
│   │   │   └── fixtures.py
│   │   ├── security/
│   │   │   └── cross_tool_analyzer.py
│   │   └── main.py
│   ├── requirements.txt
│   └── tests/
├── frontend/
│   ├── src/
│   │   └── services/
│   │       └── api.js
│   ├── package.json
│   └── vite.config.js
├── configs/
├── docs/
├── render.yaml
└── README.md
```

Additional modules and files may exist in the repository; this tree
highlights the main components relevant to the documented demo.

------------------------------------------------------------------------

## Future Work

-   Integrate AgentShield with live agent runtimes through enforceable
    tool adapters.
-   Strengthen taint propagation across tool inputs, outputs, and
    transformations.
-   Expand provenance-aware semantic risk evaluation.
-   Add policy coverage for more tools and multi-step attack patterns.
-   Evaluate false positives and false negatives using reproducible
    benign and adversarial datasets.
-   Expand multilingual prompt-injection testing.
-   Improve audit visualisation, policy administration, and operational
    monitoring.

------------------------------------------------------------------------

## Contributing

Contributions, issue reports, and suggestions are welcome. When
proposing a security rule or detection capability, include a
reproducible scenario, expected decision, and test evidence.

------------------------------------------------------------------------

## Project

**AgentShield --- Provenance-Aware Runtime Security Middleware for AI
Agents**

Repository: https://github.com/SiddharthTarde9500/Agentshield

Built as a hackathon prototype focused on safer AI-agent tool execution.
