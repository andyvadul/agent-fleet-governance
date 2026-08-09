# Implementation Plan: Agent Fleet Governance

## Overview

Implementation follows the BUILD-SPEC milestone order (M1→M5), representing the dependency chain. Each milestone builds on the previous: Contracts + Registry first (foundation), then Door + Lanes 1 & 2 (authorization), then Lane 3 Routing Sidecar (model routing), then Eval + Observability (safety + audit), and finally Assembly (demo + compliance). All code is Python 3.11+, using pytest + Hypothesis for testing.

## Tasks

- [ ] 1. Set up project structure and contracts module (M1)
  - [ ] 1.1 Create pyproject.toml and project skeleton
    - Create `pyproject.toml` with src-layout, package "aifg", pinned deps, extras [demo] and [ood-st]
    - Create `src/contracts/__init__.py`, `src/registry/__init__.py`, `src/gateway/__init__.py`, `src/eval/__init__.py`, `src/observability/__init__.py`
    - Create directory structure per BUILD-SPEC §4
    - _Requirements: 19.1, 19.3_

  - [ ] 1.2 Implement contract Pydantic v2 models
    - Create `src/contracts/models.py` with Grant, AuditEvent, RegistryRecord and all supporting types (Person, Scopes, Budget, Escalation, DelegationEntry, Owner, Lineage, TokenUsage, Decision, enums)
    - Use `model_config = ConfigDict(extra="forbid")` on all models
    - Validate against JSON Schema files in `src/contracts/`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

  - [ ]* 1.3 Write property tests for contract models (Properties 1, 2)
    - **Property 1: Contract Serialization Round-Trip**
    - **Property 2: Contract Rejection of Invalid Documents**
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.7**

  - [ ] 1.4 Implement hash-chain module
    - Create `src/contracts/chain.py` with `canonical_json()`, `compute_hash()`, `append_event()`, `verify_chain()`
    - Hash formula: SHA-256 over canonical_json(event minus hash field) — prev_hash is inside the event
    - Canonical form: `json.dumps(obj, sort_keys=True, separators=(",",":"))`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [ ]* 1.5 Write property test for hash-chain integrity (Property 3)
    - **Property 3: Hash-Chain Integrity Round-Trip**
    - **Validates: Requirements 2.1, 2.3, 2.4, 2.6, 18.1, 18.2**

  - [ ] 1.6 Implement Ed25519 signing module
    - Create `src/contracts/signing.py` with `generate_keypair()`, `sign_grant()`, `verify_grant_signature()`
    - Include shared PEP validation helper: `validate_grant()` (signature + expiry + scope check)
    - Uses `cryptography` library for Ed25519
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [ ]* 1.7 Write property test for grant signing (Property 4)
    - **Property 4: Grant Signature Round-Trip**
    - **Validates: Requirements 3.1, 3.3**

- [ ] 2. Checkpoint - Contracts module complete
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 3. Implement registry module (M1)
  - [ ] 3.1 Implement registry store (SQLite)
    - Create `src/registry/store.py` with Store protocol and SQLite implementation
    - CRUD operations: put, get, list_all, update, delete
    - _Requirements: 4.1, 4.2, 4.7, 4.8_

  - [ ]* 3.2 Write property test for registry store (Property 6)
    - **Property 6: Registry Register/Get Round-Trip**
    - **Validates: Requirements 4.1, 4.2**

  - [ ] 3.3 Implement registry service (business logic)
    - Create `src/registry/service.py` with register, get, lineage, discover, deactivate, transition
    - Implement lifecycle state machine (registered→promoted→deprecated→decommissioned; promoted→rolled_back→promoted|decommissioned; registered→decommissioned)
    - Grantable states: registered, promoted
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9_

  - [ ]* 3.4 Write property tests for registry service (Properties 7, 8, 9)
    - **Property 7: Registry Lifecycle Transitions**
    - **Property 8: Registry Lineage Walk**
    - **Property 9: Registry Discover Filtering**
    - **Validates: Requirements 4.3, 4.4, 4.5, 4.6, 4.9**

  - [ ] 3.5 Implement registry API and CLI
    - Create `src/registry/api.py` with FastAPI endpoints: /registry/register, /registry/{id}, /registry/lineage/{id}, /registry/discover
    - Create `src/registry/cli.py` with `aifg registry register/get/lineage/discover` commands, JSON output
    - _Requirements: 4.1, 4.2, 4.5, 4.6_

  - [ ] 3.6 Implement registry sync with MockVendorRegistry
    - Create `src/registry/sync.py` with MockVendorRegistry and reconcile loop
    - Last-writer-wins on `updated_at`, local wins on tie
    - Emit registration_change AuditEvent for conflicts
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [ ]* 3.7 Write property test for sync convergence (Property 10)
    - **Property 10: Sync Convergence**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.6**

- [ ] 4. Checkpoint - Registry module complete (M1 done)
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Implement Door and Lanes 1 & 2 (M2)
  - [ ] 5.1 Implement the Door (PDP)
    - Create `src/gateway/door.py` with FastAPI app
    - Endpoints: POST /door/grant, POST /door/revoke, POST /door/kill, GET /door/revocations, POST /door/delegate
    - Grant minting: scopes from agent's authority block (intersection with request), budget ceiling from risk_tier, expiry 15min default (1-60 configurable)
    - Revocation list: in-memory, ETag-based
    - Kill blocks re-minting (transitions agent lifecycle out of grantable states)
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 7.1, 7.2_

  - [ ]* 5.2 Write property tests for Door (Properties 11, 12, 13)
    - **Property 11: Door Scope Intersection**
    - **Property 12: Door Lifecycle Gating**
    - **Property 13: Door Budget-Risk Inverse**
    - **Validates: Requirements 6.1, 6.2, 6.3, 6.5, 6.7**

  - [ ] 5.3 Implement MCP Proxy (Lane 1 PEP)
    - Create `src/gateway/mcp/proxy.py` with FastAPI app
    - Endpoint: POST /mcp/call
    - Grant validation (shared helper from contracts.signing), scope check against scopes.tools
    - Credential injection from local vault (JSON file)
    - Human approval gate: hold call when tool in requires_human, emit human_approval pending, wait 5min max
    - CLI: `aifg approve <event_id>` releases held calls
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8_

  - [ ] 5.4 Implement A2A Broker (Lane 2 PEP)
    - Create `src/gateway/a2a/broker.py` with FastAPI app
    - Endpoints: POST /a2a/discover, POST /a2a/invoke
    - Delegation: calls Door /door/delegate endpoint (re-mints with appended chain entry, re-signs)
    - Max delegation depth: 5 hops
    - Person.id preservation: NEVER modified
    - Registry-backed discover: grantable lifecycle + capability + visibility match
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8_

  - [ ]* 5.5 Write property tests for PEP validation (Properties 5, 14, 15)
    - **Property 5: Grant Expiry Enforcement**
    - **Property 14: Kill Switch Revocation**
    - **Property 15: PEP Scope Enforcement**
    - **Validates: Requirements 3.4, 7.1, 7.2, 7.4, 7.5, 8.2, 9.6, 10.3**

  - [ ]* 5.6 Write property tests for A2A Broker (Properties 16, 17)
    - **Property 16: Person Identity Preservation**
    - **Property 17: Delegation Chain Growth**
    - **Validates: Requirements 9.2, 9.3, 9.4, 9.5, 9.7, 21.1, 21.2, 21.3, 21.4, 21.6**

  - [ ]* 5.7 Write integration test: test_person_survives_the_hop
    - Crown jewel test: A→B delegation preserves person.id, appends exactly one chain entry, B's audit events carry alice's person_id
    - Test passes with the door process dead (locality proof for PEP validation)
    - _Requirements: 9.3, 9.4, 9.5, 21.2, 21.3_

- [ ] 6. Checkpoint - Door + Lanes 1 & 2 complete (M2 done)
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Implement Routing Sidecar — Lane 3 (M3)
  - [ ] 7.1 Implement ModelProvider protocol and MockProvider
    - Create `src/gateway/ai_llm/providers.py` with ModelProvider protocol, MockProvider (deterministic, zero keys, valid token counts), LiteLLMProvider (library mode)
    - MockProvider: identical input → byte-identical output; includes confidence signal for eval
    - Provider selection from config, default to MockProvider
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

  - [ ]* 7.2 Write property test for MockProvider (Property 24)
    - **Property 24: MockProvider Determinism**
    - **Validates: Requirements 11.2**

  - [ ] 7.3 Implement guardrails middleware
    - Create `src/gateway/ai_llm/guardrails.py` with Guardrail protocol and regex reference implementations
    - Inbound: deny rules reject request, emit guardrail_triggered AuditEvent
    - Outbound: filter rules redact content, emit guardrail_triggered AuditEvent
    - No rule match → pass through unmodified, no event
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

  - [ ]* 7.4 Write property test for guardrails (Property 19)
    - **Property 19: Guardrail Correctness**
    - **Validates: Requirements 12.3, 12.4, 12.5**

  - [ ] 7.5 Implement data-scoping middleware
    - Create `src/gateway/ai_llm/scoping.py` with ScopingMiddleware
    - Resolve person's entitlements via Grant.person.entitlements_ref
    - Filter response to include only entitled records, strip others
    - Enforce original person's entitlements regardless of delegation depth
    - Deny entire response if entitlements_ref unresolvable
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

  - [ ]* 7.6 Write property test for data scoping (Property 18)
    - **Property 18: Data Scoping by Person Entitlements**
    - **Validates: Requirements 13.1, 13.3, 13.4, 13.6**

  - [ ] 7.7 Implement metering module
    - Create `src/gateway/ai_llm/metering.py`
    - Token count → AuditEvent with agent_id AND person_id
    - Async emit via background queue (never block response on audit I/O)
    - _Requirements: 10.7, 10.8_

  - [ ] 7.8 Implement the routing sidecar FastAPI app
    - Create `src/gateway/ai_llm/sidecar.py` with OpenAI-compatible /v1/chat/completions endpoint
    - Request pipeline: validate grant → guardrail-in → select model → eval hook (stub returns in-distribution for now) → call provider → failover (max 3 attempts, next tier on 5xx/timeout) → guardrail-out → scoping → meter → respond
    - Grant presented as Authorization: Bearer header
    - Accept `stream` field but return non-streamed response
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 20.1, 20.5, 20.6_

- [ ] 8. Checkpoint - Routing Sidecar complete (M3 done)
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Implement Eval module (M4)
  - [ ] 9.1 Implement OOD scorer
    - Create `src/eval/ood.py` with OODScorer protocol, HashingVectorizerScorer (default), SentenceTransformerScorer (optional [ood-st] extra)
    - Distance = 1 - max_cosine_similarity to reference inputs
    - _Requirements: 14.2, 14.3_

  - [ ] 9.2 Implement calibration and assess
    - Create `src/eval/calibration.py` for bucket table load/apply from JSON
    - Create `src/eval/assess.py` with `assess(input, calibration, scorer)` → Assessment(confidence, ood_distance)
    - Two-stage: OOD distance pre-call (input), confidence from student's reported signal post-call
    - No LLM calls on hot path
    - _Requirements: 14.1, 14.4, 14.5_

  - [ ] 9.3 Implement escalation policy
    - Create `src/eval/policy.py` with `should_escalate(assessment, escalation_config)` → Decision
    - Fires when confidence < threshold OR ood_distance > threshold
    - If may_escalate is false or to_tiers empty: halt step (denied outcome)
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5_

  - [ ]* 9.4 Write property test for eval assessment (Property 21)
    - **Property 21: Eval Assessment Computation**
    - **Validates: Requirements 14.1, 14.2, 14.4**

  - [ ]* 9.5 Write property test for escalation vs failover (Property 20)
    - **Property 20: Escalation vs. Failover Distinction**
    - **Validates: Requirements 15.1, 15.3, 15.4**

  - [ ] 9.6 Wire eval into the routing sidecar
    - Replace eval stub in sidecar with real assess() + should_escalate() calls
    - Escalation routes to first available in grant.escalation.to_tiers
    - Emit escalation AuditEvent with decision.confidence, decision.ood_distance, student model_id, teacher model_id
    - Student answer discarded on escalation before anything acts on it
    - _Requirements: 15.1, 15.2, 15.3_

- [ ] 10. Implement Observability module (M4)
  - [ ] 10.1 Implement audit store reader
    - Create `src/observability/audit_store.py` for reading/querying hash-chained JSONL streams
    - One file per component, read-only (components write their own)
    - _Requirements: 2.3, 2.4, 2.5_

  - [ ] 10.2 Implement off-path detector
    - Create `src/observability/offpath.py` with detect() function
    - Flags: missing/unknown grant_id, out-of-scope acts, unregistered targets
    - Emit one off_path_detected AuditEvent per matched condition
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_

  - [ ]* 10.3 Write property test for off-path detection (Property 22)
    - **Property 22: Off-Path Detection**
    - **Validates: Requirements 16.1, 16.2, 16.3, 16.4, 16.5**

  - [ ] 10.4 Implement fleet view
    - Create `src/observability/fleet.py` with fleet_view(streams, window) → FleetViewResult
    - Per-agent: token spend (grouped by agent_id + person_id), escalation counts, off-path alerts, kill events
    - Include detail.value aggregation alongside spend
    - Zero counts for agents with no events (never omit)
    - Reject invalid time window (start > end)
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6_

  - [ ]* 10.5 Write property test for fleet view (Property 23)
    - **Property 23: Fleet View Aggregation**
    - **Validates: Requirements 17.1, 17.2, 17.3, 17.4, 17.6**

  - [ ] 10.6 Implement chain verifier
    - Create `src/observability/verify.py` with verify_all(streams_dir) → dict[str, VerifyResult]
    - CLI: `aifg audit verify` — recompute all chains, fail loudly on tamper
    - Per-stream result: stream_id, pass/fail, first failing index
    - Empty chain = pass
    - _Requirements: 18.1, 18.2, 18.3_

  - [ ] 10.7 Implement kill switch end-to-end
    - Wire PEP revocation polling (2s interval, ETag-based conditional requests)
    - On revocation match: halt current operation, reject subsequent requests, emit kill AuditEvent
    - PEPs continue serving on poll failure until grant expiry (never fail closed on poll failure)
    - _Requirements: 7.3, 7.4, 7.5, 7.6_

- [ ] 11. Checkpoint - Eval + Observability complete (M4 done)
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 12. Assembly — Demo and Compliance (M5)
  - [ ] 12.1 Create demo seeds and records tool
    - Create `demo/seeds.py`: register 2 agents (agent-a medium risk, agent-b high risk), 1 tool (records-tool), 2 models (teacher-1, student-1 with lineage + calibration_ref)
    - Create `demo/records_tool/` MCP server over SQLite: per-person entitlements (alice: r1; bob: r1,r2)
    - Create `demo/calibration/student.json`: canned calibration table + OOD reference inputs
    - _Requirements: 22.1, 22.2_

  - [ ] 12.2 Create demo agents
    - Create `demo/agents/agent_a.py`: plain Python script, asks its sidecar, delegates one task to B via broker
    - Create `demo/agents/agent_b.py`: plain Python script, specialist, uses records tool
    - Agents import only stdlib + HTTP client (no governance imports)
    - _Requirements: 20.1, 20.2, 20.3, 20.4, 22.2_

  - [ ] 12.3 Implement compliance emitter
    - Create `src/observability/compliance.py` with emit_evidence(streams_dir, window, registry) → EvidenceBundle
    - JSON + Markdown bundle: grants minted, escalations, approvals, model lineage, chain-verification results
    - Tag with framework identifiers (NIST AI RMF, EU AI Act, ISO 42001) — metadata only, no legal claims
    - CLI: `aifg compliance emit`
    - _Requirements: 18.4, 18.5_

  - [ ] 12.4 Create docker compose and run_demo.py
    - Create `demo/compose.yaml` with services: registry-api, door, records-tool, sidecar-a, sidecar-b, agent-a, agent-b
    - Create `demo/run_demo.py`: execute all 10 scenario steps, print pass/fail per step, exit code 0/1
    - Include `--tamper` flag: flip one byte in stream, verify fails at that index
    - Zero API keys, no outbound network access
    - _Requirements: 22.1, 22.2, 22.3, 22.5_

  - [ ] 12.5 Create CLIP-ON.md document
    - How to point agent model base URL at a Routing Sidecar
    - How to wrap existing tools as governed MCP servers behind MCP Proxy
    - Grant transport: Authorization Bearer header (the api-key slot)
    - _Requirements: 20.1, 20.2, 22.4_

  - [ ]* 12.6 Write import boundary test
    - Verify no cross-module imports (only contracts + third-party allowed)
    - Check all .py files in registry, gateway, eval, observability
    - _Requirements: 19.1, 19.4_

- [ ] 13. Final checkpoint - All milestones complete
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at each milestone boundary
- Property tests validate universal correctness properties using Hypothesis (min 100 iterations)
- Unit tests validate specific examples and edge cases
- All code is Python 3.11+; the design specifies Python explicitly
- BUILD-SPEC §10 design resolutions override conflicting requirements (e.g., delegation re-mints at Door, never fail closed on revocation-poll failure, hash formula pinned)
- MockProvider enables fully offline testing — no API keys anywhere in the test suite
- The `test_person_survives_the_hop` integration test is the repo's crown jewel (BUILD-SPEC §7.4)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3", "1.4", "1.6"] },
    { "id": 3, "tasks": ["1.5", "1.7", "3.1"] },
    { "id": 4, "tasks": ["3.2", "3.3"] },
    { "id": 5, "tasks": ["3.4", "3.5", "3.6"] },
    { "id": 6, "tasks": ["3.7"] },
    { "id": 7, "tasks": ["5.1", "7.1"] },
    { "id": 8, "tasks": ["5.2", "5.3", "5.4", "7.2", "7.3"] },
    { "id": 9, "tasks": ["5.5", "5.6", "5.7", "7.4", "7.5"] },
    { "id": 10, "tasks": ["7.6", "7.7"] },
    { "id": 11, "tasks": ["7.8"] },
    { "id": 12, "tasks": ["9.1"] },
    { "id": 13, "tasks": ["9.2", "9.3"] },
    { "id": 14, "tasks": ["9.4", "9.5", "9.6"] },
    { "id": 15, "tasks": ["10.1", "10.2", "10.4", "10.6"] },
    { "id": 16, "tasks": ["10.3", "10.5", "10.7"] },
    { "id": 17, "tasks": ["12.1"] },
    { "id": 18, "tasks": ["12.2", "12.3"] },
    { "id": 19, "tasks": ["12.4", "12.5", "12.6"] }
  ]
}
```
