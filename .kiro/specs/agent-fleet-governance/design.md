# Design Document: Agent Fleet Governance

## Overview

The Agent Fleet Governance (AIFG) layer is a pluggable reference implementation that clips onto a fleet of AI agents without modifying agent code. It answers provably: which agents exist, what may each touch, which model answered each step, on whose behalf, at what cost, and what did the agent actually do.

The system is structured as five independent modules (contracts, registry, gateway, eval, observability) connected exclusively through three contract schemas (Grant, AuditEvent, RegistryRecord) and HTTP. No module imports another — the contracts are the product; modules are adapters around them.

Key design principles:
- **Reference-quality over production-complete** — every file readable in one sitting, every field explained
- **Non-invasive attachment** — agents connect by pointing a base URL at their sidecar; no SDK, plugin, or code change
- **Person identity preserved end-to-end** — delegation without impersonation through the delegation chain
- **Control plane off the hot path** — the Door mints grants infrequently; PEPs validate locally per-request
- **Eval is a tripwire, not a judge** — measures input confidence/OOD distance, never grades the answer

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph ControlPlane["Control Plane (Off Hot Path)"]
        Door["Door (PDP)<br/>FastAPI"]
        Registry["Registry<br/>SQLite + FastAPI"]
        Revocations["Revocation List"]
    end

    subgraph DataPlane["Data Plane (In Hot Path)"]
        Sidecar["Routing Sidecar<br/>(PEP, Lane 3)"]
        MCPProxy["MCP Proxy<br/>(PEP, Lane 1)"]
        A2ABroker["A2A Broker<br/>(PEP, Lane 2)"]
    end

    subgraph Eval["Eval Module"]
        Assess["assess()"]
        Calibration["Calibration Table"]
        OOD["OOD Scorer"]
        Policy["Escalation Policy"]
    end

    subgraph Observability["Observability Module"]
        AuditStore["Audit Store<br/>(Hash-chained JSONL)"]
        OffPath["Off-Path Detector"]
        FleetView["Fleet View"]
        Verify["Chain Verifier"]
        Compliance["Compliance Emitter"]
    end

    Agent["Agent (unmodified)"] -->|"POST /v1/chat/completions"| Sidecar
    Agent -->|"tool call"| MCPProxy
    Sidecar -->|"invoke"| A2ABroker

    Door -->|"mint grant"| Sidecar
    Door -->|"reads"| Registry
    Sidecar -->|"poll revocations (2s)"| Revocations
    MCPProxy -->|"poll revocations (2s)"| Revocations
    A2ABroker -->|"poll revocations (2s)"| Revocations

    Sidecar -->|"assess()"| Assess
    Sidecar -->|"events (async)"| AuditStore
    MCPProxy -->|"events"| AuditStore
    A2ABroker -->|"events"| AuditStore
    Door -->|"events"| AuditStore

    AuditStore -->|"reads"| OffPath
    AuditStore -->|"reads"| FleetView
    AuditStore -->|"reads"| Verify
    AuditStore -->|"reads"| Compliance
```

### PDP/PEP Separation

| Component | Role | Path | Validates Grant? | Contacts Door? |
|-----------|------|------|-----------------|----------------|
| Door | PDP | Control plane | N/A (mints them) | N/A |
| Routing Sidecar | PEP | Hot path (Lane 3) | Yes, locally | Only revocation poll |
| MCP Proxy | PEP | Hot path (Lane 1) | Yes, locally | Only revocation poll |
| A2A Broker | PEP | Hot path (Lane 2) | Yes, locally | Only revocation poll |

### Request Flow (Happy Path)

```mermaid
sequenceDiagram
    participant Person as Person (Alice)
    participant Door as Door (PDP)
    participant Agent as Agent A
    participant Sidecar as Sidecar (PEP)
    participant Eval as Eval
    participant Provider as MockProvider

    Person->>Door: Request grant for Agent A
    Door->>Door: Read registry, compose scopes
    Door->>Door: Sign with Ed25519
    Door-->>Person: Signed Grant

    Person->>Agent: Task + Grant
    Agent->>Sidecar: POST /v1/chat/completions
    Sidecar->>Sidecar: Validate grant (sig + expiry + scope)
    Sidecar->>Sidecar: Guardrail-in
    Sidecar->>Eval: assess(input, model_ctx)
    Eval-->>Sidecar: Assessment(confidence, ood_distance)
    Sidecar->>Sidecar: should_escalate? → No
    Sidecar->>Provider: completion(messages, student-1)
    Provider-->>Sidecar: Response + token counts
    Sidecar->>Sidecar: Guardrail-out + Scoping
    Sidecar->>Sidecar: Meter (async audit event)
    Sidecar-->>Agent: Response
```

### Delegation Flow (Person Preservation)

```mermaid
sequenceDiagram
    participant A as Agent A
    participant Broker as A2A Broker
    participant B as Agent B
    participant MCPProxy as MCP Proxy
    participant Tool as Records Tool

    A->>Broker: invoke(agent-b, task, grant[person=alice])
    Broker->>Broker: Validate grant, check delegation depth
    Broker->>Broker: Append delegation_chain entry
    Note over Broker: person.id = alice (unchanged)
    Broker->>B: Delegated grant + task
    B->>MCPProxy: tool_call(records-tool, grant[person=alice])
    MCPProxy->>MCPProxy: Scope check: alice entitled to r1 only
    MCPProxy->>Tool: Forward (credential injected)
    Tool-->>MCPProxy: Response (r1 + r2)
    MCPProxy->>MCPProxy: Scoping strips r2
    MCPProxy-->>B: Response (r1 only)
    Note over MCPProxy: AuditEvent.person_id = alice
```

## Components and Interfaces

### 1. Contracts Module (`src/contracts/`)

The foundational module imported by all others. Provides Pydantic v2 bindings for the three schemas, hash-chain utilities, and Ed25519 signing.

| File | Responsibility |
|------|---------------|
| `models.py` | Pydantic v2 models: `Grant`, `AuditEvent`, `RegistryRecord` validated against JSON Schemas |
| `chain.py` | `canonical_json()`, `compute_hash()`, `append_event()`, `verify_chain()` |
| `signing.py` | `mint_grant()` (sign), `verify_grant()` (validate signature) using Ed25519 |

**Key Interfaces:**

```python
# contracts/models.py
class Grant(BaseModel):
    model_config = ConfigDict(extra="forbid")
    grant_id: str
    version: Literal["1"]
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

class AuditEvent(BaseModel):
    model_config = ConfigDict(extra="forbid")
    event_id: str
    version: Literal["1"]
    ts: datetime
    type: AuditEventType
    agent_id: str
    person_id: str | None = None
    grant_id: str | None = None
    lane: Lane | None = None
    model_id: str | None = None
    tokens: TokenUsage | None = None
    decision: Decision | None = None
    detail: dict | None = None
    prev_hash: str = ""
    hash: str

class RegistryRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")
    record_id: str
    version: Literal["1"]
    kind: Literal["agent", "tool", "model"]
    name: str
    revision: str | None = None
    owner: Owner
    risk_tier: Literal["low", "medium", "high", "critical"]
    lifecycle: Lifecycle
    lineage: Lineage | None = None
    surfaces: Surfaces | None = None
    endpoints: Endpoints | None = None
    sync: SyncState | None = None
    registered_at: datetime
    updated_at: datetime

# contracts/chain.py
def canonical_json(event: AuditEvent) -> bytes: ...
def compute_hash(event: AuditEvent, prev_hash: str) -> str: ...
def append_event(stream_path: Path, event: AuditEvent) -> AuditEvent: ...
def verify_chain(stream_path: Path) -> VerifyResult: ...

# contracts/signing.py
def generate_keypair() -> tuple[Ed25519PrivateKey, Ed25519PublicKey]: ...
def sign_grant(grant: Grant, private_key: Ed25519PrivateKey) -> Grant: ...
def verify_grant_signature(grant: Grant, public_key: Ed25519PublicKey) -> bool: ...
```

### 2. Registry Module (`src/registry/`)

SQLite-backed store for the fleet estate. FastAPI service + CLI.

| File | Responsibility |
|------|---------------|
| `store.py` | `Store` protocol (SQLite implementation): CRUD operations on RegistryRecords |
| `service.py` | Business logic: lifecycle transitions, lineage walks, discover, deactivate |
| `api.py` | FastAPI endpoints: `/registry/register`, `/registry/{id}`, `/registry/lineage/{id}`, `/registry/discover` |
| `cli.py` | `aifg registry` CLI commands, JSON output |
| `sync.py` | `MockVendorRegistry` + reconcile loop (last-writer-wins on `updated_at`) |

**Key Interfaces:**

```python
# registry/store.py
class Store(Protocol):
    def put(self, record: RegistryRecord) -> None: ...
    def get(self, record_id: str) -> RegistryRecord | None: ...
    def list_all(self) -> list[RegistryRecord]: ...
    def update(self, record: RegistryRecord) -> None: ...
    def delete(self, record_id: str) -> None: ...

# registry/service.py
def register(store: Store, record: RegistryRecord, audit_fn: AuditFn) -> RegistryRecord: ...
def get(store: Store, record_id: str) -> RegistryRecord: ...
def lineage(store: Store, model_id: str, max_depth: int = 10) -> LineageChain: ...
def discover(store: Store, query: str, scope: str) -> list[RegistryRecord]: ...
def deactivate(store: Store, record_id: str, audit_fn: AuditFn) -> RegistryRecord: ...
def transition(store: Store, record_id: str, target: Lifecycle, audit_fn: AuditFn) -> RegistryRecord: ...
```

**Lifecycle State Machine:**

```mermaid
stateDiagram-v2
    [*] --> registered
    registered --> promoted
    registered --> decommissioned
    promoted --> deprecated
    promoted --> rolled_back
    deprecated --> decommissioned
    rolled_back --> registered
```

Grantable states: `registered`, `promoted`.

### 3. Gateway — Door (`src/gateway/door.py`)

The control plane PDP. Mints signed grants composed from registry records.

```python
# gateway/door.py (FastAPI app)
# POST /door/grant — mint a grant
# POST /door/revoke — revoke a grant_id
# POST /door/kill — revoke all grants for an agent_id
# GET  /door/revocations — ETag-based revocation list (PEPs poll this)

def mint_grant(person_id: str, agent_id: str, requested_scopes: Scopes,
               registry: RegistryService, private_key: Ed25519PrivateKey,
               policy: PolicyConfig) -> Grant: ...
def revoke_grant(grant_id: str, revocation_list: RevocationList) -> None: ...
def kill_agent(agent_id: str, active_grants: list[Grant], revocation_list: RevocationList) -> list[str]: ...
```

**Policy rules (derived from registry records, not a separate policy store):**
- Scopes ⊆ agent's record surfaces (intersection)
- Budget ceiling from risk_tier (higher risk → lower budget)
- Expiry default 15 min, configurable 1–60 min
- Refuses grants to records not in grantable lifecycle state

### 4. Gateway — MCP Proxy (`src/gateway/mcp/proxy.py`)

Lane 1 PEP: validates grants, injects credentials, forwards tool calls, audits.

```python
# gateway/mcp/proxy.py (FastAPI app)
# POST /mcp/call — tool call

async def handle_tool_call(request: ToolCallRequest, grant: Grant,
                           vault: CredentialVault, audit_fn: AuditFn) -> ToolCallResponse: ...

class CredentialVault(Protocol):
    def get_credential(self, mcp_server_id: str) -> str | None: ...
```

**Human approval gate:** When `grant.escalation.requires_human` includes the tool name, the proxy holds the call, emits `human_approval` (pending), and waits up to 5 minutes for `aifg approve <event_id>`.

### 5. Gateway — A2A Broker (`src/gateway/a2a/broker.py`)

Lane 2 PEP: registry-backed discovery, delegation with person preservation.

```python
# gateway/a2a/broker.py (FastAPI app)
# POST /a2a/discover — find agents by capability
# POST /a2a/invoke — delegate task to another agent

async def discover(query: str, scope: str, registry_url: str) -> list[AgentCard]: ...
async def invoke(from_agent: str, to_agent: str, task: dict, grant: Grant,
                 audit_fn: AuditFn) -> InvokeResult: ...
```

**Delegation chain rules:**
- Max depth: 5 hops
- Each invoke appends exactly one `DelegationEntry(from_agent, to_agent, timestamp)`
- `person.id` is NEVER modified — B acts on behalf of alice regardless of chain depth

### 6. Gateway — Routing Sidecar (`src/gateway/ai_llm/`)

Lane 3 PEP: OpenAI-compatible endpoint that agents point at as their model base URL.

| File | Responsibility |
|------|---------------|
| `sidecar.py` | FastAPI app: `/v1/chat/completions` endpoint |
| `providers.py` | `ModelProvider` protocol + `MockProvider` + `LiteLLMProvider` |
| `metering.py` | Token count → AuditEvent (agent_id AND person_id) |
| `scoping.py` | Data-scoping middleware: filter response by person's entitlements |
| `guardrails.py` | `Guardrail` protocol + regex reference implementations |

```python
# gateway/ai_llm/sidecar.py
# POST /v1/chat/completions — OpenAI-compatible

async def handle_completion(request: CompletionRequest, grant: Grant,
                            provider: ModelProvider, eval_fn: EvalFn,
                            guardrails_in: list[Guardrail],
                            guardrails_out: list[Guardrail],
                            scoping: ScopingMiddleware,
                            audit_queue: asyncio.Queue) -> CompletionResponse: ...

# gateway/ai_llm/providers.py
class ModelProvider(Protocol):
    async def completion(self, messages: list[Message], model: str) -> ProviderResponse: ...

class MockProvider:
    """Deterministic responses, zero API keys, valid token counts."""
    async def completion(self, messages: list[Message], model: str) -> ProviderResponse: ...

class LiteLLMProvider:
    """Uses litellm.acompletion() as library — never as a server."""
    async def completion(self, messages: list[Message], model: str) -> ProviderResponse: ...
```

**Request processing pipeline:**
1. Validate grant (signature + expiry + scope)
2. Guardrail-in (deny/filter inbound content)
3. Select model (student default from routing table)
4. Eval hook: `assess()` → `should_escalate()`
5. If escalation: route to teacher tier
6. Call provider (failover on 5xx/timeout, max 3 attempts)
7. Guardrail-out (filter outbound content)
8. Scoping middleware (strip records person can't see)
9. Meter (emit model_route event to async queue)
10. Respond

### 7. Eval Module (`src/eval/`)

Tripwire that judges the INPUT, never the answer. No LLM call on the hot path.

| File | Responsibility |
|------|---------------|
| `assess.py` | `assess(input, model_ctx)` → `Assessment(confidence, ood_distance)` |
| `calibration.py` | Load/apply calibration bucket table from JSON |
| `ood.py` | `OODScorer` protocol + `HashingVectorizerScorer` + optional `SentenceTransformerScorer` |
| `policy.py` | `should_escalate(assessment, escalation_config)` → `Decision` |

```python
# eval/assess.py
@dataclass
class Assessment:
    confidence: float  # 0.0–1.0, from calibration table
    ood_distance: float  # 0.0–1.0, 1 - max_cosine_similarity

def assess(input_text: str, calibration: CalibrationTable, scorer: OODScorer) -> Assessment: ...

# eval/ood.py
class OODScorer(Protocol):
    def distance(self, input_text: str, reference_inputs: list[str]) -> float: ...

class HashingVectorizerScorer:
    """Default: sklearn HashingVectorizer + cosine similarity."""
    def distance(self, input_text: str, reference_inputs: list[str]) -> float: ...

class SentenceTransformerScorer:
    """Optional [ood-st] extra: sentence-transformers embeddings."""
    def distance(self, input_text: str, reference_inputs: list[str]) -> float: ...

# eval/policy.py
@dataclass
class Decision:
    should_escalate: bool
    confidence: float
    ood_distance: float
    reason: str

def should_escalate(assessment: Assessment, escalation_config: EscalationConfig) -> Decision: ...
```

### 8. Observability Module (`src/observability/`)

Reads audit streams (never writes to them — components write their own). Off the hot path entirely.

| File | Responsibility |
|------|---------------|
| `audit_store.py` | Read/query hash-chained JSONL streams (one file per component) |
| `offpath.py` | Detect: missing/unknown grant_id, out-of-scope acts, unregistered targets |
| `fleet.py` | `fleet_view(window)`: per-agent spend, escalations, off-path alerts |
| `verify.py` | Recompute all chains, fail loudly on tamper |
| `compliance.py` | Emit evidence bundle (JSON+MD) tagged to frameworks (NIST AI RMF, EU AI Act, ISO 42001) |

```python
# observability/offpath.py
def detect(events: list[AuditEvent], grants: dict[str, Grant],
           registry: RegistrySnapshot) -> list[OffPathFinding]: ...

# observability/fleet.py
def fleet_view(streams: list[Path], window: TimeWindow) -> FleetViewResult: ...

# observability/verify.py
def verify_all(streams_dir: Path) -> dict[str, VerifyResult]: ...

# observability/compliance.py
def emit_evidence(streams_dir: Path, window: TimeWindow,
                  registry: RegistrySnapshot) -> EvidenceBundle: ...
```

## Data Models

### Grant (contract schema)

| Field | Type | Purpose |
|-------|------|---------|
| `grant_id` | `str` | Unique identifier, referenced in audit events |
| `version` | `Literal["1"]` | Contract version for evolution |
| `person` | `Person` | Initiating human (id + entitlements_ref) — never replaced |
| `agent_id` | `str` | Registry record_id of the authorized agent |
| `scopes` | `Scopes` | tools[], agents[], model_tiers[] the agent may reach |
| `budget` | `Budget?` | max_tokens, max_cost_usd ceiling |
| `escalation` | `Escalation?` | may_escalate, to_tiers[], requires_human[] |
| `delegation_chain` | `list[DelegationEntry]` | A2A hops: from_agent, to_agent, at |
| `issued_at` | `datetime` | Mint time |
| `expires_at` | `datetime` | Short-lived (default 15 min) |
| `issuer` | `str` | Door instance ID |
| `signature` | `str?` | Ed25519 signature for local validation |

### AuditEvent (contract schema)

| Field | Type | Purpose |
|-------|------|---------|
| `event_id` | `str` | Unique event identifier |
| `version` | `Literal["1"]` | Contract version |
| `ts` | `datetime` | Event timestamp |
| `type` | `AuditEventType` | One of 11 governed act types |
| `agent_id` | `str` | Acting agent |
| `person_id` | `str?` | Initiating human — present on every act |
| `grant_id` | `str?` | Grant under which the act was taken (absent = off-path) |
| `lane` | `Lane?` | mcp, a2a, ai-llm, control, runtime |
| `model_id` | `str?` | Model that answered (for model_route/escalation) |
| `tokens` | `TokenUsage?` | input + output counts |
| `decision` | `Decision?` | outcome, confidence, ood_distance, reason |
| `detail` | `dict?` | Lane-specific payload (digests, not raw content) |
| `prev_hash` | `str` | Hash of previous event (empty for first) |
| `hash` | `str` | SHA-256 over canonical_json + prev_hash |

### RegistryRecord (contract schema)

| Field | Type | Purpose |
|-------|------|---------|
| `record_id` | `str` | Unique identifier across agents, tools, models |
| `version` | `Literal["1"]` | Contract version |
| `kind` | `agent\|tool\|model` | Actor type |
| `name` | `str` | Human-readable name |
| `revision` | `str?` | Deployed version |
| `owner` | `Owner` | Named accountable human (name + contact) |
| `risk_tier` | `low\|medium\|high\|critical` | Proportionate controls |
| `lifecycle` | `Lifecycle` | State machine state |
| `lineage` | `Lineage?` | For models: teacher_id, training_run, evals, calibration_ref |
| `surfaces` | `Surfaces?` | data[], memory[] the actor touches |
| `endpoints` | `Endpoints?` | mcp, a2a_card, model_ref |
| `sync` | `SyncState?` | Cross-registry reconciliation state |
| `registered_at` | `datetime` | Registration time |
| `updated_at` | `datetime` | Last modification (used for sync conflict resolution) |

### Supporting Types

```python
class Person(BaseModel):
    id: str  # Stable, never reassigned
    entitlements_ref: str | None = None

class Scopes(BaseModel):
    tools: list[str] = []
    agents: list[str] = []
    model_tiers: list[str] = []

class Budget(BaseModel):
    max_tokens: int = 0
    max_cost_usd: float = 0.0

class Escalation(BaseModel):
    may_escalate: bool = False
    to_tiers: list[str] = []
    requires_human: list[str] = []

class DelegationEntry(BaseModel):
    from_agent: str
    to_agent: str
    at: datetime

class Owner(BaseModel):
    name: str
    contact: str | None = None

class Lineage(BaseModel):
    teacher_id: str | None = None
    training_run: str | None = None
    evals: list[str] = []
    calibration_ref: str | None = None

class TokenUsage(BaseModel):
    input: int = 0
    output: int = 0

class Decision(BaseModel):
    outcome: Literal["allowed", "denied", "escalated", "approved", "halted"]
    confidence: float | None = None
    ood_distance: float | None = None
    reason: str | None = None

# Enums
AuditEventType = Literal[
    "tool_call", "a2a_hop", "model_route", "escalation",
    "human_approval", "kill", "grant_minted", "grant_denied",
    "registration_change", "off_path_detected", "guardrail_triggered"
]
Lane = Literal["mcp", "a2a", "ai-llm", "control", "runtime"]
Lifecycle = Literal["registered", "promoted", "deprecated", "decommissioned", "rolled_back"]
```

### Storage

| Store | Technology | Scope |
|-------|-----------|-------|
| Registry | SQLite (single file) | All RegistryRecords |
| Audit Streams | Hash-chained JSONL (one file per component) | Append-only event log |
| Revocation List | In-memory (Door) + ETag-polled by PEPs | Active revoked grant_ids |
| Credential Vault | JSON file (demo) | MCP server credentials |
| Calibration Tables | JSON file per model | Confidence buckets + reference inputs |



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Contract Serialization Round-Trip

*For any* valid Grant, AuditEvent, or RegistryRecord instance, serializing the Pydantic model to JSON and then validating that JSON against the corresponding JSON Schema SHALL produce no validation errors, and parsing that JSON back into a Pydantic model SHALL produce an instance equal to the original.

**Validates: Requirements 1.1, 1.2, 1.7**

### Property 2: Contract Rejection of Invalid Documents

*For any* JSON document that contains an unknown field (not in the schema), is missing a required field, or supplies a value with an incorrect type, parsing into the corresponding Pydantic model SHALL raise a validation error identifying the offending field.

**Validates: Requirements 1.3, 1.4, 1.5**

### Property 3: Hash-Chain Integrity Round-Trip

*For any* sequence of N audit events (1 ≤ N ≤ 10,000), appending them to a stream and then verifying the chain SHALL produce a passing result. Furthermore, altering any field value of any single stored event at index i (excluding the hash field) SHALL cause verification to fail reporting index i as the first divergence.

**Validates: Requirements 2.1, 2.3, 2.4, 2.6, 18.1, 18.2**

### Property 4: Grant Signature Round-Trip

*For any* valid Grant, signing it with an Ed25519 private key and then verifying with the corresponding public key SHALL succeed. Corrupting any byte of the signature SHALL cause verification to fail.

**Validates: Requirements 3.1, 3.3**


### Property 5: Grant Expiry Enforcement

*For any* Grant whose `expires_at` timestamp is earlier than the PEP's current UTC clock minus the 5-second clock skew tolerance, the PEP SHALL reject the Grant with a denied outcome regardless of signature validity or revocation state.

**Validates: Requirements 3.4, 7.5**

### Property 6: Registry Register/Get Round-Trip

*For any* valid RegistryRecord submitted to register, subsequently calling get with the same `record_id` SHALL return a record whose fields are equal to the submitted record with `lifecycle` set to `registered`.

**Validates: Requirements 4.1, 4.2**

### Property 7: Registry Lifecycle Transitions

*For any* RegistryRecord in lifecycle state S and any target state T, if the transition S→T is in the valid transition set, it SHALL succeed and emit a `registration_change` AuditEvent with before=S and after=T. If S→T is not in the valid set, it SHALL be rejected with an error.

**Validates: Requirements 4.3, 4.4, 4.9**

### Property 8: Registry Lineage Walk

*For any* model record with a teacher chain of depth D (where D ≤ 10), calling lineage SHALL return the full chain including teacher_id, training_run, evals, and calibration_ref at each level. For chains deeper than 10, the walk SHALL stop at depth 10.

**Validates: Requirements 4.5**

### Property 9: Registry Discover Filtering

*For any* set of RegistryRecords and a scope query, discover SHALL return exactly the records whose visibility field equals the requested scope, and an empty list if no records match.

**Validates: Requirements 4.6**

### Property 10: Sync Convergence

*For any* pair of stores (local Registry and MockVendorRegistry) with any combination of unique and shared records, running one reconcile cycle SHALL cause both stores to hold identical records for every shared `record_id`, with conflicts resolved by last-writer-wins on `updated_at` (local wins on tie).

**Validates: Requirements 5.1, 5.2, 5.3, 5.6**

### Property 11: Door Scope Intersection

*For any* agent RegistryRecord with surfaces and any set of requested scopes, the minted Grant's scopes SHALL equal the intersection of the requested scopes and the agent's allowed scopes — no scope entry outside the record's surfaces SHALL appear in the Grant.

**Validates: Requirements 6.1, 6.7**


### Property 12: Door Lifecycle Gating

*For any* agent whose lifecycle state is not `registered` or `promoted`, the Door SHALL deny the grant request and emit a `grant_denied` AuditEvent.

**Validates: Requirements 6.2, 6.3**

### Property 13: Door Budget-Risk Inverse

*For any* two agents with different `risk_tier` values where agent A has a higher risk_tier than agent B, the budget ceiling granted to A SHALL be less than or equal to the budget ceiling granted to B.

**Validates: Requirements 6.5**

### Property 14: Kill Switch Revocation

*For any* grant that has been added to the revocation list (via revoke or kill), a PEP that has polled and received the updated list SHALL reject all subsequent requests using that grant with a denied outcome and emit a `kill` AuditEvent.

**Validates: Requirements 7.1, 7.2, 7.4**

### Property 15: PEP Scope Enforcement

*For any* PEP (MCP Proxy, A2A Broker, or Routing Sidecar) and any request targeting a resource not listed in the Grant's corresponding scope array (tools, agents, or model_tiers), the PEP SHALL deny the request and emit an AuditEvent with outcome denied.

**Validates: Requirements 8.2, 9.6, 10.3**

### Property 16: Person Identity Preservation

*For any* Grant minted for a person and delegated through any number of A2A hops (up to the maximum depth of 5), the `person.id` field SHALL remain byte-for-byte equal to the original Grant's `person.id` at every hop, in every AuditEvent emitted by every PEP along the chain, and in every scoping decision.

**Validates: Requirements 9.3, 9.4, 9.5, 21.1, 21.2, 21.3, 21.4, 21.6**

### Property 17: Delegation Chain Growth

*For any* A2A invoke, the delegation_chain SHALL grow by exactly one entry containing (from_agent, to_agent, timestamp). When the chain already contains 5 entries, the next invoke SHALL be denied with reason indicating maximum delegation depth reached.

**Validates: Requirements 9.2, 9.7**


### Property 18: Data Scoping by Person Entitlements

*For any* response containing tagged records and any Grant carrying a person with entitlements_ref, the Scoping Middleware SHALL pass through only records the person is entitled to see (as resolved from entitlements_ref) and strip all others. This holds regardless of delegation chain depth — the original person's entitlements are always enforced, never the downstream operator's.

**Validates: Requirements 13.1, 13.3, 13.4, 13.6**

### Property 19: Guardrail Correctness

*For any* content and configured set of guardrail rules: if an inbound deny rule matches, the request SHALL be rejected; if an outbound filter rule matches, the matching content SHALL be redacted from the response; if no rule matches, content SHALL pass through unmodified without emitting a guardrail_triggered event.

**Validates: Requirements 12.3, 12.4, 12.5**

### Property 20: Escalation vs. Failover Distinction

*For any* model request where the tripwire fires (confidence below threshold OR ood_distance above threshold), the Sidecar SHALL emit an `escalation` AuditEvent. For any model request where a provider returns an error triggering failover, the Sidecar SHALL emit a `model_route` AuditEvent. These two paths SHALL never produce the other's event type.

**Validates: Requirements 15.1, 15.3, 15.4**

### Property 21: Eval Assessment Computation

*For any* input text, calibration table, and set of reference inputs, `assess()` SHALL return confidence from the calibration bucket lookup (range [0.0, 1.0]) and ood_distance as 1 minus the maximum cosine similarity to reference inputs (range [0.0, 1.0]), without making any LLM or network call.

**Validates: Requirements 14.1, 14.2, 14.4**

### Property 22: Off-Path Detection

*For any* audit event with a missing/unknown grant_id, or referencing a target outside the grant's scope, or referencing a target not in the Registry, the Off-Path Detector SHALL emit one `off_path_detected` AuditEvent per matched condition carrying the original event_id, agent_id, person_id, and reason.

**Validates: Requirements 16.1, 16.2, 16.3, 16.4, 16.5**

### Property 23: Fleet View Aggregation

*For any* set of AuditEvents within a time window, Fleet View SHALL correctly compute per-agent token spend (sum of model_route token counts grouped by agent_id and person_id), escalation counts (count of escalation events per agent_id), and off-path alert counts (count of off_path_detected events per agent_id). Agents with no events in the window SHALL appear with zero counts rather than being omitted.

**Validates: Requirements 17.1, 17.2, 17.3, 17.4, 17.6**

### Property 24: MockProvider Determinism

*For any* input messages and model identifier, MockProvider SHALL produce byte-identical output across invocations and include valid (non-zero) token usage counts, requiring zero API keys or network access.

**Validates: Requirements 11.2**


## Error Handling

### Grant Validation Errors (All PEPs)

| Error Condition | Behavior | Event |
|----------------|----------|-------|
| Invalid Ed25519 signature | Reject request, return 403 | AuditEvent: outcome=denied, reason="invalid signature" |
| Expired grant (past clock skew) | Reject request, return 403 | AuditEvent: outcome=denied, reason="expired" |
| Revoked grant (on revocation list) | Halt immediately, return 403 | AuditEvent: type=kill |
| Missing/empty person field | Reject request, return 403 | AuditEvent: outcome=denied, reason="missing person identity" |
| Resource outside grant scope | Reject request, return 403 | AuditEvent: outcome=denied, reason="outside scope" |

### Door Errors

| Error Condition | Behavior | Event |
|----------------|----------|-------|
| Agent not in registry | Deny grant, return 404 | AuditEvent: type=grant_denied, reason="unregistered agent" |
| Agent lifecycle not grantable | Deny grant, return 403 | AuditEvent: type=grant_denied, reason="non-grantable lifecycle" |
| Budget exceeded | Deny grant, return 403 | AuditEvent: type=grant_denied, reason="budget exceeded" |

### MCP Proxy Errors

| Error Condition | Behavior | Event |
|----------------|----------|-------|
| Tool not in scope | Deny call, return 403 | AuditEvent: type=tool_call, outcome=denied |
| MCP server unreachable/timeout (30s) | Deny call, return 502 | AuditEvent: type=tool_call, outcome=error |
| Human approval timeout (5 min) | Deny held call, return 408 | AuditEvent: type=human_approval, outcome=denied |
| Credential not found in vault | Deny call, return 500 | AuditEvent: type=tool_call, outcome=error |

### A2A Broker Errors

| Error Condition | Behavior | Event |
|----------------|----------|-------|
| Delegation depth > 5 | Deny invoke, return 403 | AuditEvent: type=a2a_hop, outcome=denied, reason="max depth" |
| Target agent unreachable | Return error, no chain modification | AuditEvent: type=a2a_hop, outcome=failed |
| Target agent not in registry/grantable | Deny invoke, return 404 | AuditEvent: type=a2a_hop, outcome=denied |

### Routing Sidecar Errors

| Error Condition | Behavior | Event |
|----------------|----------|-------|
| Provider 5xx/timeout | Failover to next tier (max 3 attempts) | AuditEvent: type=model_route, detail={failover} |
| All tiers exhausted | Return error to agent, 503 | AuditEvent: type=model_route, outcome=failed |
| All escalation targets failed | Return error, 503 | AuditEvent: type=escalation, outcome=denied |
| Guardrail deny triggered | Reject request, return 403 | AuditEvent: type=guardrail_triggered, outcome=denied |

### Eval Errors

| Error Condition | Behavior | Event |
|----------------|----------|-------|
| Missing calibration_ref | Return confidence=0.0, ood_distance=1.0 (forces escalation) | — |
| Calibration file unreadable | Same as missing | — |


### Observability Errors

| Error Condition | Behavior | Event |
|----------------|----------|-------|
| Invalid time window (start > end) | Return error, 400 | — |
| Stream file corrupt/unreadable | Report as failed stream in verify | — |
| Audit I/O failure (background write) | Log error, do not block response | — |

### Revocation Polling Errors

| Error Condition | Behavior | Event |
|----------------|----------|-------|
| Door unreachable 1-2 polls | Continue with last-known list | — |
| Door unreachable 3+ consecutive polls | Reject new requests until connectivity restored | — |

### General Principles

1. **Fail closed on the governed path** — any validation failure results in denial, never silent pass-through.
2. **Fail open for audit I/O** — audit writes never block the response path; failures are logged but don't degrade agent operation.
3. **Every denial produces an AuditEvent** — the audit trail captures why any request was denied, enabling forensic review.
4. **Graceful degradation for eval** — missing calibration data forces escalation (safe default) rather than blocking.

## Testing Strategy

### Framework and Tools

- **Test framework:** pytest (Python 3.11+)
- **Property-based testing:** Hypothesis (Python)
- **Schema validation:** jsonschema library
- **Mocking:** unittest.mock + MockProvider (no network in any test)
- **Coverage:** pytest-cov

### Dual Testing Approach

#### Property-Based Tests (Hypothesis)

Each correctness property (Properties 1–24) is implemented as a Hypothesis property test with a minimum of 100 iterations. These validate universal properties across generated inputs.

**Configuration:**
```python
from hypothesis import given, settings, HealthCheck
from hypothesis import strategies as st

@settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
```

**Tag format:** Each property test is annotated with:
```python
# Feature: agent-fleet-governance, Property {N}: {title}
```


#### Unit Tests (pytest)

Example-based tests for specific scenarios, integration points, and edge cases:

- **Edge cases:** empty chains, expired grants at exact boundary, delegation at depth 5, unknown provider config
- **Integration flows:** delegation end-to-end (the crown jewel `test_person_survives_the_hop`), approval gate flow, kill switch end-to-end
- **Error conditions:** unreachable MCP server, all-tiers-failed, unresolvable entitlements_ref
- **Smoke tests:** PEP loads public key, sidecar exposes /v1/chat/completions, MockProvider starts without keys

### Test Organization

```
tests/
  test_contracts/
    test_models.py          # Properties 1, 2 (schema round-trip, rejection)
    test_chain.py           # Property 3 (hash-chain integrity)
    test_signing.py         # Property 4 (signature round-trip)
  test_registry/
    test_store.py           # Property 6 (register/get round-trip)
    test_service.py         # Properties 7, 8, 9 (lifecycle, lineage, discover)
    test_sync.py            # Property 10 (convergence)
  test_gateway/
    test_door.py            # Properties 11, 12, 13 (scope intersection, lifecycle gate, budget)
    test_pep_validation.py  # Properties 5, 14, 15 (expiry, revocation, scope enforcement)
    test_mcp_proxy.py       # MCP-specific scenarios (approval gate, credential injection)
    test_a2a_broker.py      # Properties 16, 17 (person preservation, chain growth)
    test_sidecar.py         # Properties 19, 20 (guardrails, escalation vs failover)
    test_scoping.py         # Property 18 (data scoping)
    test_providers.py       # Property 24 (MockProvider determinism)
  test_eval/
    test_assess.py          # Property 21 (assessment computation)
    test_policy.py          # Escalation policy decisions
    test_ood.py             # OOD scorer implementations
  test_observability/
    test_offpath.py         # Property 22 (off-path detection)
    test_fleet.py           # Property 23 (fleet view aggregation)
    test_verify.py          # Chain verification (shares Property 3)
    test_compliance.py      # Evidence bundle emission
  test_integration/
    test_delegation.py      # test_person_survives_the_hop (crown jewel)
    test_kill_switch.py     # End-to-end kill flow
    test_escalation.py      # Tripwire → teacher routing
    test_failover.py        # Failover ≠ escalation distinction
  test_boundaries/
    test_imports.py         # Module isolation check (no cross-module imports)
```

### Key Test Specifications (from BUILD-SPEC §7)

1. **Contract round-trips:** Every Pydantic model validates against its JSON Schema; unknown-field and missing-required cases fail.
2. **Chain:** Append N events → verify; mutate any one → verify fails at that index.
3. **Grant validation at a PEP:** Valid passes; expired fails; signature-tampered fails; out-of-scope tool fails; revoked fails after one poll tick — all with the door process dead (locality proof).
4. **Delegation (`test_person_survives_the_hop`):** A→B hop preserves `person.id`, appends exactly one chain entry, and B's audit events carry alice's `person_id`.
5. **Tripwire:** Canned calibration + reference inputs → routine prompt does not escalate, OOD prompt does; assert the `escalation` event's `decision` fields.
6. **Failover ≠ escalation:** Provider error triggers tier failover with a `model_route` event; low confidence triggers `escalation` — assert the two paths emit different event types.
7. **Scoping:** Alice never receives r2 through any path (direct, delegated).

### Property Test ↔ Property Mapping

| Test File | Properties Covered | Min Iterations |
|-----------|-------------------|----------------|
| test_models.py | 1, 2 | 100 |
| test_chain.py | 3 | 100 |
| test_signing.py | 4 | 100 |
| test_pep_validation.py | 5, 14, 15 | 100 |
| test_store.py | 6 | 100 |
| test_service.py | 7, 8, 9 | 100 |
| test_sync.py | 10 | 100 |
| test_door.py | 11, 12, 13 | 100 |
| test_a2a_broker.py | 16, 17 | 100 |
| test_scoping.py | 18 | 100 |
| test_sidecar.py | 19, 20 | 100 |
| test_assess.py | 21 | 100 |
| test_offpath.py | 22 | 100 |
| test_fleet.py | 23 | 100 |
| test_providers.py | 24 | 100 |

### Import Boundary Test

A dedicated test enforces the module isolation constraint (Requirement 19):

```python
# tests/test_boundaries/test_imports.py
def test_no_cross_module_imports():
    """Verify that no module imports another module's packages.
    
    Allowed: contracts, third-party libs, stdlib.
    Forbidden: registry importing gateway, eval importing observability, etc.
    """
    module_dirs = ["registry", "gateway", "eval", "observability"]
    for module in module_dirs:
        for py_file in Path(f"src/{module}").rglob("*.py"):
            imports = extract_imports(py_file)
            for imp in imports:
                for other in module_dirs:
                    if other != module:
                        assert not imp.startswith(f"aifg.{other}"), \
                            f"{py_file} imports {imp} (cross-module violation)"
```
