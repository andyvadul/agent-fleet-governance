# Technical Design Document — Agent Fleet Governance

## Overview

This document details the technical design for a pluggable governance layer that attaches to a fleet of AI agents from outside — no agent code changes. The layer answers provably: which agents exist, what may each touch, which model answered each step, on whose behalf, at what cost, and what did the agent actually do.

The system comprises five modules connected solely through three shared contract schemas (Grant, AuditEvent, RegistryRecord):

1. **Contracts** — JSON Schemas + Pydantic v2 bindings + signing + chain hashing
2. **Registry** — SQLite-backed store of all actors (agents, tools, models) with lifecycle management
3. **Gateway** — Three-lane data plane (MCP proxy, A2A broker, routing sidecar) plus the Door control plane
4. **Eval** — Two-stage tripwire (OOD distance pre-call, calibrated confidence post-call) + escalation policy
5. **Observability** — Hash-chained audit streams, off-path detection, fleet view, compliance evidence

### Key Design Resolutions (§10 BUILD-SPEC)

The following resolutions override any conflicting earlier design decisions:

- **Authorization source is `authority`, never `surfaces`.** The registry record's `authority` block ({tools, agents, model_tiers}) is the ceiling; `surfaces` is observability metadata only.
- **Delegation re-mints at the Door.** The A2A broker calls a Door `delegate` endpoint; only the Door signs grants.
- **Never fail closed on revocation-poll failure.** PEPs serve until grant expiry when Door is unreachable.
- **Kill blocks re-minting** by transitioning the agent's registry record out of grantable states.
- **Two-stage eval:** OOD distance pre-call (input), calibrated confidence post-call (student signal → calibration table).
- **Failover is always `model_route`**, never `escalation`, even when failover lands on teacher.
- **`requires_human` matches MCP method names**, not server ids.
- **Grant transport:** `Authorization: Bearer` value (api-key slot).
- **`escalation.may_escalate` gates the tripwire** — if false/empty, halt step (denied), never serve student answer.
- **Lifecycle graph pinned:** registered→promoted; promoted→deprecated→decommissioned; promoted→rolled_back→(promoted|decommissioned); registered→decommissioned.
- **Shared PEP validation lives in `contracts.signing.validate`.**
- **Streaming: not implemented** — sidecar accepts `stream` field, returns non-streamed response.

## Architecture

### High-Level Component Diagram

```mermaid
graph TB
    subgraph ControlPlane["Control Plane (off hot path)"]
        Door["Door (PDP)<br/>FastAPI<br/>mint · delegate · revoke"]
        Registry["Registry<br/>SQLite<br/>lifecycle · lineage · discover"]
    end

    subgraph DataPlane["Data Plane (in hot path, per-agent)"]
        Sidecar["Routing Sidecar (PEP)<br/>OpenAI-compatible endpoint<br/>validate · route · meter · eval hook"]
        MCPProxy["MCP Proxy (PEP)<br/>validate · inject cred · forward · audit"]
        A2ABroker["A2A Broker (PEP)<br/>discover · invoke with delegation"]
    end

    subgraph Shared["Shared (import boundary)"]
        Contracts["contracts/<br/>models · chain · signing"]
    end

    subgraph Observability["Observability (readers)"]
        AuditStore["Audit Store<br/>hash-chained JSONL"]
        OffPath["Off-Path Detector"]
        FleetView["Fleet View<br/>spend + value + escalations"]
    end

    Agent["Agent (unchanged)"] -->|"Authorization: Bearer grant"| Sidecar
    Agent -->|tool calls| MCPProxy
    Agent -->|delegate| A2ABroker

    Sidecar -->|validate locally| Contracts
    MCPProxy -->|validate locally| Contracts
    A2ABroker -->|validate locally| Contracts

    A2ABroker -->|"delegate endpoint"| Door
    Door -->|reads| Registry
    Door -->|"mints/re-signs"| Contracts

    Sidecar -->|events async| AuditStore
    MCPProxy -->|events| AuditStore
    A2ABroker -->|events| AuditStore
    Door -->|events| AuditStore

    OffPath -->|reads| AuditStore
    FleetView -->|reads| AuditStore
```

### Request Flow — Model Call (Lane 3)

```mermaid
sequenceDiagram
    participant Agent
    participant Sidecar as Routing Sidecar
    participant Eval as Eval Module
    participant Provider as ModelProvider
    participant Audit as Audit Store
    participant Door

    Agent->>Sidecar: POST /v1/chat/completions<br/>Authorization: Bearer {grant}
    Sidecar->>Sidecar: contracts.signing.validate(grant)
    alt Grant invalid
        Sidecar-->>Agent: 403 denied
        Sidecar->>Audit: model_route(denied)
    end
    Sidecar->>Sidecar: Guardrail inbound check
    Sidecar->>Eval: assess_pre_call(input)
    Eval-->>Sidecar: ood_distance
    Sidecar->>Provider: completion(messages, student_model)
    Provider-->>Sidecar: response + confidence_signal
    Sidecar->>Eval: assess_post_call(confidence_signal, calibration)
    Eval-->>Sidecar: calibrated_confidence
    alt Tripwire fires (low confidence OR high OOD)
        alt may_escalate=true AND to_tiers non-empty
            Sidecar->>Sidecar: Discard student answer
            Sidecar->>Provider: completion(messages, teacher_model)
            Provider-->>Sidecar: teacher_response
            Sidecar->>Audit: escalation event
        else may_escalate=false OR to_tiers empty
            Sidecar-->>Agent: 403 halted (denied)
            Sidecar->>Audit: escalation(denied)
        end
    end
    Sidecar->>Sidecar: Guardrail outbound + Scoping
    Sidecar->>Audit: model_route(allowed) [async, non-blocking]
    Sidecar-->>Agent: response
```


### Delegation Flow (Lane 2 — A2A)

```mermaid
sequenceDiagram
    participant AgentA as Agent A
    participant Broker as A2A Broker
    participant Door
    participant AgentB as Agent B
    participant MCPProxy as MCP Proxy
    participant Tool as Records Tool

    AgentA->>Broker: invoke(target=agent-b, grant)
    Broker->>Broker: contracts.signing.validate(grant)
    Broker->>Broker: Check agent-b in scopes.agents
    Broker->>Door: POST /delegate (grant, from=A, to=B)
    Door->>Door: Verify grant signature
    Door->>Door: Append {from:A, to:B, at:now} to delegation_chain
    Door->>Door: Re-sign grant (Ed25519)
    Door-->>Broker: delegated_grant (same person, new chain entry)
    Broker->>AgentB: invoke with delegated_grant
    AgentB->>MCPProxy: tool_call (Authorization: Bearer delegated_grant)
    MCPProxy->>MCPProxy: validate grant, enforce person_id=alice for scoping
    MCPProxy->>Tool: forward call
    Tool-->>MCPProxy: response
    MCPProxy-->>AgentB: scoped response (alice's entitlements)
    AgentB-->>Broker: result
    Broker->>Broker: Emit a2a_hop event (person_id=alice)
    Broker-->>AgentA: result
```

### Kill Switch Flow

```mermaid
sequenceDiagram
    participant Operator
    participant Door
    participant Registry
    participant PEP as Sidecar/MCP/A2A (PEPs)

    Operator->>Door: kill(agent_id)
    Door->>Door: Find all active grants for agent
    Door->>Door: Add all to revocation list
    Door->>Registry: Transition agent → decommissioned
    Door->>Door: Emit kill AuditEvent
    loop Every 2 seconds
        PEP->>Door: GET /revocations (If-None-Match: etag)
        Door-->>PEP: 200 updated list | 304 not modified
    end
    Note over PEP: Grant found on revocation list
    PEP->>PEP: Halt operation, reject subsequent requests
    PEP->>PEP: Emit kill AuditEvent
```

## Components and Interfaces

### contracts/signing.py — Shared PEP Validation

All PEPs import this single module for grant validation (module-isolation rule intact).

```python
"""contracts/signing.py — Ed25519 signing and shared PEP validation."""
from dataclasses import dataclass
from typing import Literal

@dataclass
class ValidationResult:
    valid: bool
    reason: str | None = None  # "invalid_signature", "expired", "missing_person", etc.

def mint(grant_dict: dict, private_key: bytes) -> str:
    """Sign a Grant's canonical JSON (excluding 'signature' field) with Ed25519.
    
    Returns the hex-encoded signature string to attach to the grant.
    """
    ...

def validate(
    grant_dict: dict,
    public_key: bytes,
    *,
    clock_skew_tolerance_seconds: int = 5,
    revocation_set: set[str] | None = None,
) -> ValidationResult:
    """Shared PEP validation: signature + expiry + person presence + revocation check.
    
    Imported by MCP Proxy, A2A Broker, and Routing Sidecar.
    Does NOT check scope (scope semantics differ per PEP).
    
    Checks (in order):
    1. Ed25519 signature over canonical_json(grant minus signature field)
    2. expires_at > now - clock_skew_tolerance
    3. person.id is present and non-empty
    4. grant_id not in revocation_set (if provided)
    
    Returns ValidationResult(valid=True) or ValidationResult(valid=False, reason=...).
    """
    ...

def canonical_json(obj: dict, *, exclude_keys: set[str] | None = None) -> bytes:
    """Deterministic JSON: sort_keys=True, separators=(',', ':'), UTF-8 encoded.
    
    If exclude_keys provided, those top-level keys are removed before serialization.
    Used for both grant signing and audit event hashing.
    """
    ...
```

### contracts/chain.py — Hash-Chained Audit

```python
"""contracts/chain.py — Audit event hashing and chain verification."""
from dataclasses import dataclass

@dataclass
class VerifyResult:
    valid: bool
    verified_count: int
    first_failure_index: int | None = None

def compute_hash(event_dict: dict) -> str:
    """SHA-256 hex over canonical_json(event minus 'hash' field).
    
    prev_hash is a field INSIDE the event JSON and is hashed once as part of
    the canonical representation — no separate concatenation of prev_hash bytes.
    (§10 resolution 7)
    """
    ...

def append(stream: list[dict], event_dict: dict) -> dict:
    """Set prev_hash from last event (or '' for first), compute hash, return completed event."""
    ...

def verify(stream: list[dict]) -> VerifyResult:
    """Recompute all hashes; return pass with count or fail with first divergent index."""
    ...
```

### contracts/models.py — Pydantic v2 Bindings

```python
"""contracts/models.py — Pydantic v2 models generated from JSON Schemas."""
from pydantic import BaseModel, ConfigDict
from datetime import datetime

class Person(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str
    entitlements_ref: str | None = None

class DelegationEntry(BaseModel):
    model_config = ConfigDict(extra="forbid")
    from_agent: str
    to_agent: str
    at: datetime

class Scopes(BaseModel):
    model_config = ConfigDict(extra="forbid")
    tools: list[str] = []
    agents: list[str] = []
    model_tiers: list[str] = []

class Budget(BaseModel):
    model_config = ConfigDict(extra="forbid")
    max_tokens: int | None = None
    max_cost_usd: float | None = None

class Escalation(BaseModel):
    model_config = ConfigDict(extra="forbid")
    may_escalate: bool = True
    to_tiers: list[str] = []
    requires_human: list[str] = []  # MCP method names (action classes), NOT server ids

class Grant(BaseModel):
    """Short-lived scoped authority token. Validated locally by all PEPs."""
    model_config = ConfigDict(extra="forbid")
    grant_id: str
    version: str = "1"
    person: Person
    agent_id: str
    scopes: Scopes
    budget: Budget | None = None
    escalation: Escalation | None = None
    delegation_chain: list[DelegationEntry] = []
    issued_at: datetime
    expires_at: datetime
    issuer: str
    signature: str | None = None

class Authority(BaseModel):
    """Standing authority ceiling on a RegistryRecord. Grant scopes = request ∩ authority."""
    model_config = ConfigDict(extra="forbid")
    tools: list[str] = []
    agents: list[str] = []
    model_tiers: list[str] = []

class Owner(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str
    contact: str | None = None

class Lineage(BaseModel):
    model_config = ConfigDict(extra="forbid")
    teacher_id: str | None = None
    training_run: str | None = None
    evals: list[str] = []
    calibration_ref: str | None = None

class RegistryRecord(BaseModel):
    """One record shape for agents, tools, and models."""
    model_config = ConfigDict(extra="forbid")
    record_id: str
    version: str = "1"
    kind: str  # "agent" | "tool" | "model"
    name: str
    revision: str | None = None
    owner: Owner
    risk_tier: str  # "low" | "medium" | "high" | "critical"
    lifecycle: str = "registered"
    lineage: Lineage | None = None
    authority: Authority | None = None  # The authorization ceiling (§10 resolution 1)
    surfaces: dict | None = None  # Observability metadata ONLY, never auth input
    endpoints: dict | None = None
    sync: dict | None = None
    visibility: str | None = None  # "shared" | team_id | absent=everywhere (§10 res 13)
    registered_at: datetime | None = None
    updated_at: datetime | None = None

class Decision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    outcome: str  # "allowed" | "denied" | "escalated" | "approved" | "halted"
    confidence: float | None = None
    ood_distance: float | None = None
    reason: str | None = None

class AuditEvent(BaseModel):
    """Hash-chained record of a governed act."""
    model_config = ConfigDict(extra="forbid")
    event_id: str
    version: str = "1"
    ts: datetime
    type: str
    agent_id: str
    person_id: str | None = None
    grant_id: str | None = None
    lane: str | None = None
    model_id: str | None = None
    tokens: dict | None = None
    decision: Decision | None = None
    detail: dict | None = None  # May contain 'value' for fleet_view aggregation (§10 res 14)
    prev_hash: str = ""
    hash: str = ""
```


### gateway/door.py — Control Plane (PDP)

```python
"""gateway/door.py — Policy Decision Point. Off the hot path."""
from typing import Protocol

class DoorService(Protocol):
    def mint_grant(
        self,
        person_id: str,
        agent_id: str,
        requested_scopes: dict,
        *,
        ttl_minutes: int = 15,
    ) -> dict:
        """Mint a signed grant.
        
        1. Look up agent's RegistryRecord
        2. Verify lifecycle in grantable states (registered, promoted)
        3. Compose scopes = intersection(requested, record.authority)
           - authority = {tools, agents, model_tiers} — the ceiling
           - surfaces is NEVER used as authorization input (§10 res 1)
        4. Set budget ceiling from risk_tier policy
        5. Set expires_at = issued_at + ttl (default 15min, configurable 1-60min)
        6. Sign with Ed25519 private key
        7. Emit grant_minted AuditEvent
        """
        ...

    def delegate(
        self,
        grant_dict: dict,
        from_agent: str,
        to_agent: str,
    ) -> dict:
        """Re-mint a grant for delegation (§10 resolution 2).
        
        1. Verify presented grant's Ed25519 signature
        2. Verify grant not expired and not revoked
        3. Verify to_agent in grant's scopes.agents
        4. Verify delegation_chain depth < 5
        5. Append {from_agent, to_agent, at: now} to delegation_chain
        6. Re-sign the grant (only the Door signs — broker NEVER modifies chain)
        7. Return the re-signed grant
        
        The broker calls this endpoint; it never touches delegation_chain itself
        (doing so would invalidate the Ed25519 signature).
        """
        ...

    def revoke(self, grant_id: str) -> None:
        """Add grant_id to revocation list. Emit kill AuditEvent."""
        ...

    def kill(self, agent_id: str) -> None:
        """Kill an agent: revoke all active grants AND transition lifecycle (§10 res 4).
        
        1. Find all grants for agent where expires_at > now and not already revoked
        2. Add all to revocation list
        3. Transition registry record out of grantable states (→ decommissioned)
        4. Emit kill AuditEvent with agent_id and list of revoked grant_ids
        
        Without the lifecycle transition, a killed agent simply requests a fresh grant.
        """
        ...

    def get_revocations(self, etag: str | None = None) -> tuple[set[str], str]:
        """Return current revocation set + ETag for conditional polling."""
        ...
```

### gateway/ai_llm/sidecar.py — Routing Sidecar (PEP, Lane 3)

```python
"""gateway/ai_llm/sidecar.py — OpenAI-compatible endpoint, data plane PEP."""

# FastAPI app exposing /v1/chat/completions
# Grant arrives as Authorization: Bearer value (§10 resolution 10)

async def chat_completions(request: CompletionRequest) -> CompletionResponse:
    """OpenAI-compatible endpoint. Accepts 'stream' field, always returns non-streamed (§10 res 16).
    
    Flow:
    1. Extract grant from Authorization: Bearer header
    2. contracts.signing.validate(grant, public_key, revocation_set=last_known_revocations)
    3. Check requested model tier in scopes.model_tiers
    4. Guardrail inbound check
    5. Eval pre-call: compute ood_distance from input
    6. Call student model via ModelProvider
    7. Eval post-call: map student's confidence_signal → calibrated_confidence
    8. If tripwire fires:
       a. Discard student answer BEFORE anything acts on it (§10 res 5)
       b. If may_escalate=true AND to_tiers non-empty:
          - Route to first available in escalation.to_tiers
          - Emit escalation event
       c. If may_escalate=false OR to_tiers empty (§10 res 11):
          - Halt step (denied outcome)
          - Emit audit event with signals
          - NEVER serve student answer
    9. On provider error (5xx / timeout):
       - Failover: remaining scopes.model_tiers first, then escalation.to_tiers (§10 res 8)
       - Event is ALWAYS model_route, never escalation (even if failover lands on teacher)
       - Max 3 provider calls per request
    10. Guardrail outbound check
    11. Scoping middleware (person's entitlements)
    12. Meter tokens (input + output), emit model_route AuditEvent [async, non-blocking]
    13. Return response
    """
    ...
```

### gateway/ai_llm/providers.py — Model Provider Abstraction

```python
"""gateway/ai_llm/providers.py — ModelProvider protocol + implementations."""
from typing import Protocol
from dataclasses import dataclass

@dataclass
class CompletionResult:
    content: str
    tokens_input: int
    tokens_output: int
    confidence_signal: float | None = None  # Student's self-reported signal for eval

class ModelProvider(Protocol):
    def completion(self, messages: list[dict], model: str) -> CompletionResult:
        """Single completion method. Returns content + token usage + optional confidence."""
        ...

class MockProvider:
    """Deterministic mock: identical input → byte-identical output. Zero API keys.
    
    Returns confidence_signal in responses for eval module consumption.
    """
    ...

class LiteLLMProvider:
    """Wraps litellm.completion() as library call — never deployed as server (§5 rule 6)."""
    ...
```

### gateway/mcp/proxy.py — MCP Proxy (PEP, Lane 1)

```python
"""gateway/mcp/proxy.py — Lane 1 PEP: validate → scope check → credential inject → forward → audit."""

class MCPProxy:
    def handle_tool_call(self, grant_dict: dict, tool_server_id: str, method: str, args: dict) -> dict:
        """Process a governed tool call.
        
        1. contracts.signing.validate(grant) — local, no Door contact
        2. Check tool_server_id in grant.scopes.tools
        3. Check if method name is in grant.escalation.requires_human (§10 res 9):
           - requires_human holds MCP method names (action classes like 'record_write')
           - scopes.tools holds MCP server ids
           - If match: hold call, emit human_approval(pending), wait up to 5min
        4. Retrieve credential for tool_server_id from local vault
        5. Forward request to MCP server
        6. Emit tool_call AuditEvent with agent_id, person_id, outcome
        """
        ...
```

### gateway/a2a/broker.py — A2A Broker (PEP, Lane 2)

```python
"""gateway/a2a/broker.py — Lane 2 PEP: discover + invoke with delegation."""

class A2ABroker:
    def discover(self, capability: str, scope: str | None = None) -> list[dict]:
        """Registry-backed discovery.
        
        Returns agents in grantable state (registered/promoted) whose capabilities
        match and whose visibility matches scope or is absent (absent = everywhere).
        """
        ...

    def invoke(self, grant_dict: dict, from_agent: str, to_agent: str, payload: dict) -> dict:
        """Invoke target agent with delegation.
        
        1. contracts.signing.validate(grant) — local
        2. Check to_agent in grant.scopes.agents
        3. Call Door.delegate(grant, from_agent, to_agent) (§10 res 2)
           - Door verifies, appends hop, re-signs
           - Broker NEVER modifies delegation_chain (would invalidate signature)
           - Max depth 5 hops
        4. Forward payload to target agent with delegated grant
        5. On success: emit a2a_hop event with person_id from original grant
        6. On target unreachable/error: emit a2a_hop(failed), return error,
           original grant untouched (chain not modified on failure)
        """
        ...
```

### eval/assess.py — Two-Stage Assessment

```python
"""eval/assess.py — The tripwire: input statistics + student signal, never answer content."""
from dataclasses import dataclass

@dataclass
class Assessment:
    confidence: float  # 0.0 to 1.0, from calibration table
    ood_distance: float  # 0.0 to 1.0, higher = further from training distribution

def assess_pre_call(input_text: str, reference_inputs: list[str], scorer) -> float:
    """Stage 1 (pre-call): Compute OOD distance.
    
    ood_distance = 1 - max(cosine_similarity(input, ref) for ref in reference_inputs)
    Default scorer: HashingVectorizer. Optional: SentenceTransformerScorer with [ood-st] extra.
    """
    ...

def assess_post_call(confidence_signal: float, calibration_table: dict) -> float:
    """Stage 2 (post-call): Map student's self-reported signal to calibrated confidence.
    
    The student reports a confidence signal. The calibration table (JSON file referenced
    by model's RegistryRecord calibration_ref) maps that signal to historical accuracy.
    
    This NEVER judges answer content — it reads the student's self-reported signal only.
    (§10 resolution 5)
    """
    ...

def should_escalate(assessment: Assessment, thresholds: dict) -> bool:
    """Returns True if confidence < threshold OR ood_distance > threshold."""
    ...
```

### eval/policy.py — Escalation Decision

```python
"""eval/policy.py — Escalation policy enforcement."""
from dataclasses import dataclass

@dataclass
class EscalationDecision:
    should_escalate: bool
    can_escalate: bool  # may_escalate=true AND to_tiers non-empty
    halted: bool  # Tripwire fired but cannot escalate → halt (§10 res 11)
    target_tier: str | None = None

def decide(assessment, grant_escalation: dict) -> EscalationDecision:
    """Apply escalation policy from the grant.
    
    If tripwire fires:
      - If may_escalate=true AND to_tiers non-empty → escalate to first in to_tiers
      - If may_escalate=false OR to_tiers empty → halt step (denied)
        NEVER serve student's answer in this case (§10 resolution 11)
    """
    ...
```


### observability/offpath.py — Off-Path Detection

```python
"""observability/offpath.py — Detect ungoverned acts."""

class OffPathDetector:
    def detect(self, event: dict, known_grants: dict, registry_ids: set[str]) -> list[dict]:
        """Flag off-path conditions on an audit event.
        
        Conditions checked:
        1. Missing grant_id OR grant_id not matching any valid grant → "no valid grant"
        2. Tool/model target outside grant's scopes → "outside grant scope"
        3. Target record_id not in registry → "unregistered target"
        
        Demo trigger (§10 res 6): direct ungoverned call to records-tool bypassing MCP proxy.
        The tool server logs no-grant access; detector flags "no valid grant."
        No sidecar egress log — sidecar does not observe agent's raw network traffic.
        
        Returns one off_path_detected event per matched condition.
        """
        ...
```

### observability/fleet.py — Fleet View

```python
"""observability/fleet.py — Aggregate fleet observability."""
from dataclasses import dataclass
from datetime import datetime

@dataclass
class AgentMetrics:
    agent_id: str
    spend_tokens_input: int
    spend_tokens_output: int
    value: dict | None  # Aggregated detail.value from completion events (§10 res 14)
    escalation_count: int
    offpath_count: int
    alerts: list[dict]  # kill events, etc.

def fleet_view(
    events: list[dict],
    start: datetime,
    end: datetime,
) -> dict[str, AgentMetrics]:
    """Aggregate per-agent metrics within time window.
    
    Meters value alongside spend (§10 resolution 14):
    - Spend: sum tokens from model_route events
    - Value: aggregate detail.value from completion events
    - Escalations: count escalation events
    - Off-path: count off_path_detected events
    - Alerts: kill events
    """
    ...
```

### registry/service.py — Lifecycle Management

```python
"""registry/service.py — Registry business logic with pinned lifecycle graph."""

# Pinned lifecycle transition graph (§10 resolution 12):
VALID_TRANSITIONS: dict[str, set[str]] = {
    "registered": {"promoted", "decommissioned"},
    "promoted": {"deprecated", "rolled_back"},
    "deprecated": {"decommissioned"},
    "rolled_back": {"promoted", "decommissioned"},
    # decommissioned is terminal — no transitions out
}

GRANTABLE_STATES: set[str] = {"registered", "promoted"}

class RegistryService:
    def register(self, record: dict) -> dict:
        """Register a new record. Sets lifecycle='registered'. Rejects duplicate record_id."""
        ...

    def transition(self, record_id: str, target_state: str) -> dict:
        """Transition lifecycle per pinned graph. Rejects invalid transitions."""
        ...

    def discover(self, capability: str | None = None, scope: str | None = None) -> list[dict]:
        """Discovery respecting visibility field (§10 res 13).
        
        Returns records where:
        - visibility == scope (exact match), OR
        - visibility is absent/None (discoverable everywhere)
        """
        ...

    def lineage(self, model_id: str, max_depth: int = 10) -> list[dict]:
        """Walk teacher_id references up to max_depth."""
        ...
```

## Data Models

### RegistryRecord (key fields for governance)

| Field | Type | Purpose |
|-------|------|---------|
| `record_id` | string | Unique identifier |
| `kind` | "agent" \| "tool" \| "model" | Actor type |
| `lifecycle` | enum | Pinned state machine (§10 res 12) |
| `authority` | {tools, agents, model_tiers} | **Authorization ceiling** — what the Door may grant (§10 res 1) |
| `surfaces` | {data, memory} | Observability metadata ONLY, never auth input |
| `visibility` | string \| absent | Discovery scope: "shared" \| team_id \| absent=everywhere (§10 res 13) |
| `risk_tier` | "low"\|"medium"\|"high"\|"critical" | Drives budget ceiling |
| `lineage` | {teacher_id, training_run, evals, calibration_ref} | Model provenance + eval tripwire config |

### Grant (key fields)

| Field | Type | Purpose |
|-------|------|---------|
| `grant_id` | string | Unique, referenced by audit events |
| `person` | {id, entitlements_ref} | Initiating human — NEVER replaced by agent identity |
| `agent_id` | string | Registry id of granted agent |
| `scopes` | {tools, agents, model_tiers} | Composed as intersection(request, authority) |
| `escalation` | {may_escalate, to_tiers, requires_human} | `requires_human` = MCP method names (§10 res 9) |
| `delegation_chain` | [{from_agent, to_agent, at}] | A2A hops; only Door appends + re-signs (§10 res 2) |
| `signature` | string | Ed25519 over canonical_json(grant minus signature) |

### AuditEvent (key fields)

| Field | Type | Purpose |
|-------|------|---------|
| `type` | enum | The governed act (tool_call, model_route, escalation, kill, etc.) |
| `person_id` | string | The human on whose behalf — always present for governed acts |
| `grant_id` | string \| absent | Absent = off-path finding |
| `decision` | {outcome, confidence, ood_distance, reason} | Why the component acted |
| `detail` | object | May carry `value` for fleet_view aggregation (§10 res 14) |
| `prev_hash` | string | Previous event's hash; "" for first event |
| `hash` | string | SHA-256(canonical_json(event minus hash)) — prev_hash inside (§10 res 7) |

### Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> registered
    registered --> promoted
    registered --> decommissioned
    promoted --> deprecated
    promoted --> rolled_back
    deprecated --> decommissioned
    rolled_back --> promoted
    rolled_back --> decommissioned
    decommissioned --> [*]

    note right of registered: Grantable ✓
    note right of promoted: Grantable ✓
```

### Grant Composition Logic

```
grant.scopes = {
    tools:       intersection(requested.tools, agent_record.authority.tools),
    agents:      intersection(requested.agents, agent_record.authority.agents),
    model_tiers: intersection(requested.model_tiers, agent_record.authority.model_tiers),
}
# surfaces is NEVER consulted for this computation
```

### Failover vs Escalation (§10 res 8)

```
On provider error (5xx / timeout):
    Try: remaining models in scopes.model_tiers
    Then: escalation.to_tiers as last resort
    Event type: ALWAYS "model_route" (availability)
    
On tripwire fire (low confidence / high OOD):
    Discard student answer
    Route to: escalation.to_tiers[0]
    Event type: ALWAYS "escalation" (safety)
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Contract Serialization Round-Trip

*For any* valid JSON document conforming to a contract schema (Grant, AuditEvent, or RegistryRecord), parsing it into its Pydantic model and serializing back to JSON SHALL produce output that still validates against the corresponding JSON Schema.

**Validates: Requirements 1.2, 1.7**

### Property 2: Contract Strict Validation

*For any* valid JSON document with one randomly-chosen mutation (an extra field added, a required field removed, or a field's type changed), the Contract Module SHALL raise a validation error that identifies the specific violation.

**Validates: Requirements 1.3, 1.4, 1.5**

### Property 3: Additive-Only Schema Evolution

*For any* valid JSON document and any subset of optional fields omitted from it, the Contract Module SHALL accept the document without raising a validation error.

**Validates: Requirements 1.6**

### Property 4: Hash Chain Integrity Round-Trip

*For any* sequence of N audit events (1 ≤ N ≤ 10,000), appending all events to a stream and then verifying SHALL produce a passing result with verified_count = N; and for any single event at index i whose any non-hash field is altered, verification SHALL fail at exactly index i.

**Validates: Requirements 2.1, 2.3, 2.4, 2.6**

### Property 5: Ed25519 Signing Round-Trip

*For any* valid Grant dictionary, signing with a private key and then validating with the corresponding public key SHALL produce a valid result; and for any single byte changed in the canonical JSON representation, validation SHALL fail with reason "invalid_signature".

**Validates: Requirements 3.1, 3.3**

### Property 6: PEP Local Grant Rejection (Locality Proof)

*For any* Grant that is expired (beyond 5s clock skew tolerance) OR has a tampered signature OR has a missing/empty person field OR appears in the revocation set, a PEP SHALL reject the Grant with no network call to the Door — validation passes with the Door process dead.

**Validates: Requirements 3.3, 3.4, 7.5, 7.6**

### Property 7: Grant Scopes = Intersection of Request ∩ Authority

*For any* grant request with arbitrary requested scopes and any agent RegistryRecord with an `authority` block, the minted Grant's scopes SHALL equal the set intersection of the request and the authority block across all three dimensions (tools, agents, model_tiers). The `surfaces` field SHALL never affect the computed scopes. If the agent's lifecycle is not in {registered, promoted}, the grant SHALL be denied.

**Validates: Requirements 6.1, 6.3, 6.7**

### Property 8: Kill Blocks Re-Minting

*For any* agent that has been killed, all its active grants SHALL appear on the revocation list AND its registry record's lifecycle SHALL be in a non-grantable state, such that any subsequent grant request for that agent SHALL be denied.

**Validates: Requirements 7.2, 4.9**

### Property 9: Delegation Re-Mints at Door Preserving Person

*For any* valid delegation from agent A to agent B (up to depth 5), the Door's delegate endpoint SHALL append exactly one entry to delegation_chain, re-sign the grant, and the resulting grant's `person.id` SHALL be byte-for-byte identical to the original. The broker SHALL never modify delegation_chain itself.

**Validates: Requirements 9.2, 9.3, 21.2**

### Property 10: Failover is model_route, Escalation is escalation

*For any* provider error (5xx/timeout) triggering failover — trying remaining scopes.model_tiers then escalation.to_tiers — the emitted audit event type SHALL be "model_route" (never "escalation"), even when failover lands on a teacher model. Conversely, *for any* tripwire fire triggering safety escalation, the event type SHALL be "escalation".

**Validates: Requirements 10.5, 15.4**

### Property 11: Tripwire Routing Decision

*For any* input where the tripwire fires (confidence below threshold OR ood_distance above threshold): if `may_escalate=true` AND `to_tiers` is non-empty, the student's answer SHALL be discarded before anything acts on it and the request SHALL be re-routed to teacher; if `may_escalate=false` OR `to_tiers` is empty, the step SHALL halt with denied outcome and the student's answer SHALL never be served. *For any* input where the tripwire does not fire, the student's response SHALL be served without escalation.

**Validates: Requirements 15.1, 15.3, 15.6**

### Property 12: Data Scoping Enforces Person Entitlements

*For any* response containing tagged records and any Grant (direct or delegated), the scoping middleware SHALL pass only records the Grant's `person.entitlements_ref` resolves to, regardless of the operating agent's own entitlements or the delegation depth. Record r2 SHALL never reach a person entitled only to r1 through any code path.

**Validates: Requirements 13.1, 13.2, 9.5**

### Property 13: Off-Path Detection Flags Ungoverned Acts

*For any* audit event with a missing/unknown grant_id, the off-path detector SHALL flag it as "no valid grant." *For any* event recording an act targeting a resource outside the grant's scopes, the detector SHALL flag "outside grant scope." *For any* event referencing a target not in the registry, the detector SHALL flag "unregistered target."

**Validates: Requirements 16.1, 16.2, 16.3**

### Property 14: Fleet View Aggregation Correctness

*For any* set of audit events within a time window, fleet_view SHALL produce per-agent totals where: spend = sum of tokens from model_route events; escalation_count = count of escalation events; offpath_count = count of off_path_detected events; value = aggregation of detail.value from completion events. An agent with no events in the window SHALL appear with zero counts, not be omitted.

**Validates: Requirements 17.1, 17.2, 17.3, 17.7**

### Property 15: Registry Lifecycle Transition Enforcement

*For any* registry record in state S and any requested target state T, the transition SHALL succeed if and only if (S, T) is in the pinned transition graph: registered→{promoted, decommissioned}; promoted→{deprecated, rolled_back}; deprecated→{decommissioned}; rolled_back→{promoted, decommissioned}. All other transitions SHALL be rejected.

**Validates: Requirements 4.9**

### Property 16: Sync Convergence Round-Trip

*For any* initial distribution of records across local and vendor stores, a single reconcile cycle SHALL result in both stores holding identical records for every shared record_id, with conflicts resolved by last-writer-wins on `updated_at` (local wins on tie).

**Validates: Requirements 5.1, 5.2, 5.6**

### Property 17: Two-Stage Eval Assessment

*For any* input text and reference set, OOD distance SHALL equal 1 minus the maximum cosine similarity between the input and any reference input. *For any* student confidence signal, the calibrated confidence SHALL equal the value looked up in the calibration table for that signal bucket. The assessment SHALL make zero LLM calls and SHALL never evaluate answer content.

**Validates: Requirements 14.1, 14.2, 14.4**

## Error Handling

### Grant Validation Errors (All PEPs)

| Condition | Behavior | Audit Event |
|-----------|----------|-------------|
| Invalid Ed25519 signature | Reject immediately, no retry | decision.outcome="denied", reason="invalid_signature" |
| Expired (beyond 5s skew) | Reject immediately | decision.outcome="denied", reason="expired" |
| Missing/empty person.id | Reject immediately | decision.outcome="denied", reason="missing_person" |
| Grant on revocation list | Halt current operation | type="kill", grant_id + agent_id + person_id |
| Door unreachable for revocation poll | **Continue serving** until grant expiry (§10 res 3) | No event — this is expected behavior |

### Door Errors

| Condition | Behavior | Audit Event |
|-----------|----------|-------------|
| Agent not in registry | Deny grant request | type="grant_denied", reason="unregistered_agent" |
| Agent lifecycle not grantable | Deny grant request | type="grant_denied", reason="non_grantable_lifecycle" |
| Delegation depth > 5 | Deny delegation | Broker emits a2a_hop(denied, reason="max_depth") |
| Delegation target not in scopes.agents | Deny delegation | Broker emits a2a_hop(denied, reason="out_of_scope") |

### Provider Errors (Sidecar)

| Condition | Behavior | Audit Event |
|-----------|----------|-------------|
| HTTP 5xx from provider | Failover: scopes.model_tiers → escalation.to_tiers (§10 res 8) | type="model_route" (never "escalation") |
| 30s timeout | Same failover logic | type="model_route" |
| All tiers exhausted (max 3 calls) | Return error to agent | type="model_route", outcome="failed" |

### MCP Proxy Errors

| Condition | Behavior | Audit Event |
|-----------|----------|-------------|
| Tool not in scopes.tools | Deny call | type="tool_call", outcome="denied" |
| Method in requires_human | Hold 5min max, then timeout→deny | type="human_approval", outcome="pending"→"denied" |
| Target MCP server unreachable/30s timeout | Deny call | type="tool_call", outcome="failed" |

### Eval/Escalation Errors

| Condition | Behavior | Audit Event |
|-----------|----------|-------------|
| Tripwire fires + may_escalate=true | Discard student, escalate to teacher | type="escalation" |
| Tripwire fires + may_escalate=false/to_tiers empty | **Halt step** (§10 res 11) — never serve student answer | type="escalation", outcome="halted" |
| calibration_ref missing | Default confidence=0.0, ood=1.0 → triggers escalation | Normal escalation flow |
| All escalation targets fail | Deny request | type="escalation", outcome="denied" |

### Sync Errors

| Condition | Behavior | Audit Event |
|-----------|----------|-------------|
| Vendor registry unreachable | Skip cycle, local unchanged | AuditEvent recording failure |
| Equal updated_at timestamps | Local copy wins (tiebreaker) | registration_change with winning_source="local" |

## Testing Strategy

### Property-Based Testing (PBT)

This feature is highly suitable for property-based testing due to its rich algebraic structure: round-trips (serialization, chain verification, signing), set operations (intersection for scopes), state machines (lifecycle), and invariants (person preservation, scope enforcement).

**Library:** [Hypothesis](https://hypothesis.readthedocs.io/) (Python)

**Configuration:** Minimum 100 iterations per property test. Each property test tagged with:
```python
# Feature: agent-fleet-governance, Property {N}: {property_text}
```

**Property tests implement Properties 1–17 from the Correctness Properties section above.**

### Unit Tests (Example-Based)

Unit tests complement PBT for specific scenarios, edge cases, and integration points:

- **First event in chain:** prev_hash is empty string (Req 2.2)
- **Empty stream verification:** returns pass with count 0 (Req 2.5)
- **PEP startup:** loads public key from config without network (Req 3.2)
- **Budget ceiling mapping:** each risk_tier maps to expected ceiling (Req 6.5)
- **Approval flow:** hold → approve → release; hold → deny → reject (Req 8.6, 8.7)
- **Unreachable MCP server:** connection error → denied with reason (Req 8.8)
- **Streaming field:** accepts stream=true, returns non-streamed response (Req 10.1)
- **Student default routing:** valid request routes to student tier (Req 10.4)
- **All tiers failed:** returns error response (Req 10.6)
- **MockProvider determinism:** identical input → byte-identical output (Req 11.2)
- **Off-path demo:** direct ungoverned call to records-tool flagged (Req 16.4, §10 res 6)

### Integration Tests

- **Delegation crown jewel** (`test_person_survives_the_hop`): A→B preserves person_id, grows chain by 1, B's audit events carry alice's person_id
- **Kill end-to-end:** kill → sidecar halts within poll interval → kill event emitted
- **Full demo scenario:** run_demo.py 10 steps pass with MockProvider and zero keys
- **Tamper detection:** flip one byte → verification fails at correct index
- **Module isolation:** import boundary check (no cross-module imports except contracts)

### Test Isolation

- All tests run with **MockProvider** — zero network, zero API keys
- Door process dead tests prove PEP locality (§7.3)
- No external dependencies (SQLite in-memory for registry tests)
- Hypothesis strategies generate valid contract instances from schema constraints
