# Implementation Plan: Agent Fleet Governance

## Overview

A pluggable governance layer for a fleet of AI agents — reference implementation in Python 3.11+. Build follows BUILD-SPEC §5 milestone order: Contracts+Registry → Door+Lanes 1&2 → Routing Sidecar → Eval+Observability → Assembly. Each milestone ends with its "done when" acceptance checks. All code uses MockProvider (zero API keys). Eval is an in-process library imported by the sidecar, not a service.

## Tasks

- [ ] 1. M1 — Contracts + Registry (Part 8)

  - [ ] 1.1 Create project structure and pyproject.toml
    - Create `pyproject.toml` with src-layout, package name "aifg", Python 3.11+, pinned deps (pydantic, cryptography, fastapi, uvicorn, httpx, litellm, jsonschema, scikit-learn, pytest, pytest-asyncio, hypothesis), extras: [demo], [ood-st] (sentence-transformers)
    - Create `src/contracts/__init__.py`, `src/registry/__init__.py`, `src/gateway/__init__.py`, `src/eval/__init__.py`, `src/observability/__init__.py`
    - Create directory structure per BUILD-SPEC §4
    - _Reqs: 19.1, 19.3_

  - [ ] 1.2 Implement contracts/models.py — Pydantic v2 bindings
    - Define Pydantic v2 models: Grant, AuditEvent, RegistryRecord, Person, Scopes, Budget, Escalation, DelegationEntry, Authority, Owner, Lineage, Decision
    - All models use `ConfigDict(extra="forbid")` for strict validation
    - RegistryRecord.authority is the authorization ceiling (§10 res 1); surfaces is observability only
    - Escalation.requires_human holds MCP method names (§10 res 9); Scopes.tools holds server ids
    - RegistryRecord.visibility field for discovery scoping (§10 res 13)
    - AuditEvent.detail may contain 'value' for fleet_view aggregation (§10 res 14)
    - _Reqs: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [ ] 1.3 Validate bindings against the EXISTING JSON Schemas
    - The three schemas ALREADY EXIST and are authoritative: `src/contracts/grant.schema.json`, `src/contracts/audit-event.schema.json`, `src/contracts/registry-record.schema.json` (hyphenated filenames, committed). Do NOT create, rename, or modify them — code conforms to schemas, never the reverse (§5 rule 4)
    - Write pytest tests: every Pydantic model validates against its JSON Schema (round-trip); unknown-field and missing-required cases fail
    - _Reqs: 1.1, 1.2, 1.7_

  - [ ]* 1.4 Write property tests for contract schemas (Properties 1–3)
    - **Property 1: Contract Serialization Round-Trip** — parse valid JSON → Pydantic → serialize → still validates against JSON Schema
    - **Property 2: Contract Strict Validation** — one random mutation (extra field, missing required, wrong type) → validation error
    - **Property 3: Additive-Only Schema Evolution** — any subset of optional fields omitted → accepted
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 1.2, 1.3, 1.4, 1.5, 1.6, 1.7**

  - [ ] 1.5 Implement contracts/chain.py — hash-chained audit
    - Use the single `canonical_json(obj, exclude_keys)` defined in contracts/signing.py (sort_keys=True, separators=(',',':'), UTF-8) — one definition shared by signing and chain, not two copies
    - `compute_hash(event_dict)` — SHA-256 hex over canonical_json(event minus 'hash'); prev_hash is inside the JSON, hashed once (§10 res 7)
    - `append(stream, event_dict)` — set prev_hash from last event ('' for first), compute hash
    - `verify(stream)` → VerifyResult(valid, verified_count, first_failure_index)
    - _Reqs: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [ ] 1.6 Write property test for hash chain integrity (Property 4)
    - **Property 4: Hash Chain Integrity Round-Trip** — append N events → verify passes with count=N; alter any non-hash field at index i → verify fails at index i
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 2.1, 2.3, 2.4, 2.6**

  - [ ] 1.7 Implement contracts/signing.py — Ed25519 signing and shared PEP validation
    - `mint(grant_dict, private_key)` → hex-encoded Ed25519 signature over canonical_json(grant minus 'signature')
    - `validate(grant_dict, public_key, clock_skew_tolerance_seconds=5, revocation_set=None)` → ValidationResult
    - Validation checks: signature, expiry, person.id present, revocation_set membership
    - This is the shared PEP validation (§10 res 15) imported by all PEPs
    - _Reqs: 3.1, 3.2, 3.3, 3.4, 7.4, 7.5_

  - [ ]* 1.8 Write property test for Ed25519 signing (Property 5)
    - **Property 5: Ed25519 Signing Round-Trip** — sign with private key → validate with public key passes; any byte changed → "invalid_signature"
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 3.1, 3.3**

  - [ ] 1.9 Implement registry/store.py — SQLite Store protocol
    - Store protocol: put(record), get(record_id), list_all(), delete(record_id)
    - SQLite implementation with in-memory option for tests
    - _Reqs: 4.1, 4.2, 4.7, 4.8_

  - [ ] 1.10 Implement registry/service.py — lifecycle + lineage + discover
    - Pinned lifecycle graph (§10 res 12): registered→promoted; promoted→deprecated→decommissioned; promoted→rolled_back→(promoted|decommissioned); registered→decommissioned
    - GRANTABLE_STATES = {registered, promoted}
    - `register(record)` — sets lifecycle='registered', rejects duplicate record_id
    - `transition(record_id, target_state)` — validates against pinned graph
    - `lineage(model_id, max_depth=10)` — walks teacher_id references
    - `discover(capability, scope)` — respects visibility field (§10 res 13): visibility==scope OR visibility absent
    - Emit registration_change AuditEvent for every mutation
    - _Reqs: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9_

  - [ ]* 1.11 Write property test for lifecycle transitions (Property 15)
    - **Property 15: Registry Lifecycle Transition Enforcement** — transition succeeds iff (S,T) in pinned graph; all other transitions rejected
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 4.9**

  - [ ] 1.12 Implement registry/api.py — FastAPI app
    - Endpoints: POST /register, GET /records/{id}, POST /transition, GET /lineage/{model_id}, GET /discover, GET /health
    - JSON request/response using contract schemas
    - _Reqs: 4.1, 4.2, 4.5, 4.6, 19.2_

  - [ ] 1.13 Implement registry/cli.py — aifg registry commands
    - Commands: `aifg registry register`, `get`, `lineage`, `discover`, `transition`
    - JSON output to stdout, exit code 0/1
    - _Reqs: 4.1, 4.2, 4.5, 4.6_

  - [ ] 1.14 Implement registry/sync.py — reconcile loop + MockVendorRegistry
    - MockVendorRegistry: in-memory store with same interface as local registry
    - Reconcile: compare by record_id, copy missing records to other store
    - Conflict resolution: last-writer-wins on updated_at; local wins on tie (§10 res)
    - Emit registration_change AuditEvent for every conflict resolution
    - Handle unreachable vendor: skip cycle, emit failure AuditEvent
    - _Reqs: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [ ]* 1.15 Write property test for sync convergence (Property 16)
    - **Property 16: Sync Convergence Round-Trip** — any initial distribution, single reconcile → both stores hold identical records per shared record_id
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 5.1, 5.2, 5.6**

  - [ ] 1.16 Implement observability/audit_store.py — append/read JSONL streams
    - AuditWriter: async queue-based background writer (never blocks response)
    - Append: dequeue → compute_hash (link prev_hash) → write one JSON line
    - Read: load stream from JSONL file for observability consumers
    - One file per component (door.jsonl, sidecar-a.jsonl, etc.)
    - _Reqs: 2.1, 2.2, 10.8_

  - [ ] 1.17 Create demo/records_tool/ — MCP server over SQLite (the demo cast, built first)
    - Per-person entitlements: alice→[r1], bob→[r1, r2]
    - Methods: record_read(record_id), record_write(record_id, data) — record_write is requires_human action class
    - Off-path detection support: log no-grant access to its audit stream (§10 res 6) — in the M1 ungoverned baseline, EVERY access logs as no-grant
    - Second instance: same server code runs as hr-tool (TOOL_ID=hr-tool, own DB + credential)
    - _Reqs: 13.1, 13.2, 16.4, 22.2_

  - [ ] 1.18 Create demo/calibration/student.json — canned calibration table + OOD reference inputs
    - signal_buckets mapping confidence_signal ranges to historical_accuracy
    - thresholds: confidence_min=0.6, ood_distance_max=0.7
    - reference_inputs: set of routine questions about records
    - _Reqs: 14.1, 14.2, 22.2_

  - [ ] 1.19 Create demo/seeds.py — register the demo cast
    - Register: agent-a (medium risk), agent-b (high risk), records-tool, hr-tool, teacher-1, student-1
    - hr-tool: NOT in agent-a's authority.tools, team-scoped visibility, own vault credential — the governed-deny + discovery-scoping demo target
    - student-1 lineage: teacher_id=teacher-1, training_run, evals, calibration_ref=demo/calibration/student.json
    - Set authority blocks on agent records (tools, agents, model_tiers)
    - Set visibility fields for discovery testing
    - _Reqs: 22.1, 4.1, 4.5_

  - [ ] 1.20 Create demo/agents/agent_a.py and agent_b.py — plain Python scripts (the cast's actors)
    - Imports only stdlib + generic HTTP client (no governance imports, §5 rule 2)
    - agent_a steps: attempt hr-tool call, routine question, routine question under scripted student failure, OOD question, scoped request for r2, delegate to agent-b, record_write, off-path direct call to records-tool
    - agent_b: specialist, uses records-tool; with a delegated grant its tool calls carry person_id=alice
    - Until governance exists, the agents run UNGOVERNED: tool calls go direct to records-tool (logged as no-grant); model calls hit a trivial demo-local canned-response endpoint (20 lines, demo fixture, not governance code). M2 routes tool calls through the proxy; M3 flips MODEL_BASE_URL to the sidecars
    - _Reqs: 20.1, 20.3, 20.4, 22.2, 8.2, 10.5, 9.5_

  - [ ] 1.21 Create demo/run_demo.py — incremental acceptance script
    - Built at M1 with step 1 (Seen: register the cast, verify lineage + discovery scoping) plus the ungoverned-baseline demonstration (agents run; records-tool logs no-grant access — the invisible-fleet "before" picture)
    - Each later milestone APPENDS its steps; M5 finalizes the 12-step numbering, --tamper, and the fresh-clone compose run
    - _Reqs: 22.2_

  - [ ] 1.22 M1 Checkpoint — verify contracts + registry + demo cast
    - Verify: `aifg registry register/get/lineage/discover` work against seed data
    - Verify: sync round-trip test passes (change record on either side, reconcile converges)
    - Verify: every mutation emits a chained audit event
    - Verify: demo cast registered; ungoverned baseline runs (run_demo step 1 green, no-grant access visible)
    - Ensure all tests pass, ask the user if questions arise.

- [ ] 2. M2 — Door + Lanes 1 & 2 (Part 9)

  - [ ] 2.1 Implement gateway/door.py — Control Plane (PDP)
    - FastAPI app with endpoints: POST /mint, POST /delegate, POST /revoke, POST /kill, GET /revocations
    - `mint_grant`: validate the person's IdP token first (signature + expiry vs configured issuer key; person.id = sub; missing/invalid → grant_denied, §10 res 18) → read agent record → verify lifecycle in GRANTABLE_STATES → compose scopes = intersection(request, authority) (§10 res 1) → set budget from risk_tier → set TTL (default 15min) → sign Ed25519 → emit grant_minted event
    - Demo IdP: keypair in demo/keys (idp.key/idp.pub); CLI `aifg demo login <person>` mints the person's short-lived token. PEPs never receive or validate IdP tokens
    - `delegate`: verify presented grant → verify to_agent in scopes.agents → verify depth < 5 → append hop → re-sign (§10 res 2) — broker NEVER modifies chain
    - `revoke`: add to revocation list → emit kill event
    - `kill`: revoke all active grants + transition lifecycle to decommissioned (§10 res 4) → emit kill event
    - `get_revocations`: return set + ETag for conditional polling
    - CLI: `aifg door grant <person_id> <agent_id> [--scopes JSON] [--ttl MINUTES]`, `aifg door revoke <grant_id>`, `aifg door kill <agent_id>` — JSON out, exit 0/1
    - _Reqs: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 7.1, 7.2, 9.2_

  - [ ]* 2.2 Write property tests for grant minting (Properties 6, 7, 8)
    - **Property 6: PEP Local Grant Rejection** — expired/tampered/missing-person/revoked grants rejected with no Door network call
    - **Property 7: Grant Scopes = Intersection** — minted scopes = request ∩ authority; surfaces never affects scopes; non-grantable lifecycle → denied
    - **Property 8: Kill Blocks Re-Minting** — killed agent's grants on revocation list AND lifecycle non-grantable → fresh grant request denied
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 3.3, 3.4, 6.1, 6.3, 6.7, 7.2, 7.5, 7.6, 4.9**

  - [ ] 2.3 Implement gateway/mcp/proxy.py — MCP Proxy (PEP, Lane 1)
    - `handle_tool_call`: validate grant locally (contracts.signing.validate) → check tool_server_id in scopes.tools → check method name in requires_human (§10 res 9) → inject credential from local vault → forward → emit tool_call event
    - Human approval gate: if method in requires_human, hold call, emit human_approval(pending), wait up to 5min
    - CLI: implement `aifg approve <event_id>` and `aifg deny <event_id>` (release / reject a held call)
    - Revocation polling (2s interval, ETag); never fail closed on poll failure (§10 res 3)
    - Grant arrives as Authorization: Bearer (§10 res 10)
    - _Reqs: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 7.3, 7.4, 7.6_

  - [ ] 2.4 Implement gateway/a2a/broker.py — A2A Broker (PEP, Lane 2)
    - `discover`: registry-backed, returns agents in grantable state matching capability + visibility (§10 res 13)
    - `invoke`: validate grant locally → check to_agent in scopes.agents → call Door delegate endpoint (§10 res 2) → forward payload with delegated grant → emit a2a_hop event with person_id
    - Broker NEVER modifies delegation_chain itself (would invalidate signature)
    - Max depth 5 hops; on failure: emit a2a_hop(failed), return error, original grant untouched
    - _Reqs: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 21.2_

  - [ ]* 2.5 Write property test for delegation (Property 9)
    - **Property 9: Delegation Re-Mints at Door Preserving Person** — Door appends exactly one entry, re-signs, person.id byte-for-byte identical; broker never modifies chain
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 9.2, 9.3, 21.2**

  - [ ] 2.6 Write integration test: test_person_survives_the_hop
    - The delegation crown-jewel test (§7.4): A→B hop preserves person.id, appends exactly one chain entry, B's audit events carry alice's person_id
    - Test runs with Door process alive (delegation needs Door); PEP validation is local
    - _Reqs: 9.2, 9.3, 9.5, 21.2, 21.3_

  - [ ] 2.7 Write unit tests for Door and Lane 1/2
    - Test: tampered grant rejected by PEP with Door dead (locality proof, §7.3)
    - Test: expired grant rejected by PEP with Door dead
    - Test: approval gate holds call, `aifg approve` releases; `aifg deny` rejects
    - Test: tool not in scopes.tools → denied
    - Test: delegation depth > 5 → denied
    - Test: target agent not in scopes.agents → denied
    - _Reqs: 3.3, 3.4, 7.6, 8.2, 8.5, 8.6, 8.7, 9.6, 9.7_

  - [ ] 2.8 M2 Checkpoint — verify Door + Lanes 1 & 2
    - Verify: delegation test (test_person_survives_the_hop) passes
    - Verify: tampered or expired grant rejected by PEP with no Door involvement
    - Verify: approval-gated call blocks until approved
    - Verify: demo cast's tool calls now route through the proxy; run_demo extended with steps 2 (Granted, authority strip visible), 3 (Denied: hr-tool), 8 (Delegated, person survives), 9 (Held: record_write approval)
    - Ensure all tests pass, ask the user if questions arise.

- [ ] 3. M3 — Lane 3: Routing Sidecar (Part 10)

  - [ ] 3.1 Implement gateway/ai_llm/providers.py — ModelProvider protocol
    - ModelProvider protocol: `completion(messages, model) → CompletionResult`
    - CompletionResult: content, tokens_input, tokens_output, confidence_signal
    - MockProvider: deterministic (identical input → byte-identical output), zero keys, returns confidence_signal for eval consumption
    - LiteLLMProvider: wraps litellm.completion() as library call (§5 rule 6), never as server
    - Scripted failure mode: configurable one-time 5xx for a named model (drives the demo failover step — teacher answers under model_route, §10 res 8)
    - _Reqs: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

  - [ ] 3.2 Implement gateway/ai_llm/guardrails.py — inbound/outbound filtering
    - Guardrail protocol: callable accepting content, returning pass/deny/filter decision
    - Regex reference implementations for inbound (deny) and outbound (filter/redact)
    - On match: emit guardrail_triggered AuditEvent with lane="ai-llm", agent_id, person_id
    - On no match: pass through unmodified, no event
    - _Reqs: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

  - [ ] 3.3 Implement gateway/ai_llm/scoping.py — data-scoping middleware
    - Resolve person's entitlements via Grant.person.entitlements_ref
    - Filter response to include only records the person is entitled to see
    - Delegated grant: enforce original person's entitlements, not operator's (§10 res)
    - If entitlements_ref unresolvable: deny entire response
    - Emit guardrail_triggered AuditEvent when content is redacted
    - _Reqs: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

  - [ ] 3.4 Write property test for data scoping (Property 12)
    - **Property 12: Data Scoping Enforces Person Entitlements** — only records matching person's entitlements pass through; r2 never reaches person entitled only to r1 through any path
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 13.1, 13.2, 9.5**

  - [ ] 3.5 Implement gateway/ai_llm/metering.py — token metering
    - Meter tokens (input + output) per request
    - Emit model_route AuditEvent with agent_id, person_id, model_id, token counts
    - Async emit (non-blocking on response path)
    - _Reqs: 10.7, 10.8, 21.4, 21.6_

  - [ ] 3.6 Implement gateway/ai_llm/sidecar.py — OpenAI-compatible endpoint
    - FastAPI app exposing POST /v1/chat/completions
    - Grant arrives as Authorization: Bearer (§10 res 10)
    - Flow: validate grant (contracts.signing.validate) → guardrail inbound → **eval stub** (returns "in distribution" until M4) → call provider → failover on error → guardrail outbound → scoping → meter → respond
    - Failover: remaining scopes.model_tiers first, then escalation.to_tiers (§10 res 8); event ALWAYS model_route (never escalation); max 3 calls
    - Streaming: accept `stream` field, always return non-streamed (§10 res 16)
    - Revocation polling (2s, ETag); never fail closed on poll failure (§10 res 3)
    - Audit events async (queue + background writer) — never block response on I/O
    - _Reqs: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 7.3, 7.4, 7.5, 7.6, 20.1_

  - [ ] 3.7 Write property test for failover vs escalation (Property 10)
    - **Property 10: Failover is model_route, Escalation is escalation** — provider error → model_route event (never escalation) even when failover lands on teacher; tripwire fire → escalation event
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 10.5, 15.4**

  - [ ] 3.8 Write unit tests for sidecar
    - Test: valid request routes to student tier (default)
    - Test: accepts stream=true, returns non-streamed response
    - Test: all tiers failed → error response with model_route(failed)
    - Test: MockProvider determinism (identical input → byte-identical output)
    - Test: invalid/unknown provider name → fail to start with error message
    - Test: grant with model tier outside scopes → denied
    - _Reqs: 10.1, 10.4, 10.6, 11.2, 11.5, 11.6, 10.3_

  - [ ] 3.9 Implement observability/fleet.py — fleet view aggregation
    - `fleet_view(events, start, end)` → dict[str, AgentMetrics]
    - AgentMetrics: spend (tokens), value (detail.value aggregation, §10 res 14), escalation_count, offpath_count, alerts
    - Per agent+person grouping from model_route events
    - Agent with no events → zero counts, not omitted
    - Invalid window (start > end) → error
    - _Reqs: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7_

  - [ ]* 3.10 Write property test for fleet view aggregation (Property 14)
    - **Property 14: Fleet View Aggregation Correctness** — spend = sum tokens from model_route events; escalation_count = count escalation events; offpath_count = count off_path_detected events; value = aggregated detail.value; agent with no events → zero counts
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 17.1, 17.2, 17.3, 17.7**

  - [ ] 3.11 M3 Checkpoint — verify routing sidecar
    - Verify: agent A (unchanged except base URL) gets answers via sidecar
    - Verify: spend shows per agent AND per person in fleet_view
    - Verify: provider failover test passes (5xx → next tier, model_route event)
    - Verify: MockProvider makes all of this run keyless
    - Verify: demo agents' MODEL_BASE_URL flipped from the demo stub to their sidecars; run_demo extended with steps 4 (Routine), 5 (Failover), 7 (Scoped) and the full r2-through-b assert on step 8
    - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. M4 — Eval + Observability (Part 11)

  - [ ] 4.1 Implement eval/ood.py — OOD scoring
    - OODScorer protocol
    - HashingVectorizerScorer (default): cosine similarity between input and reference inputs
    - SentenceTransformerScorer: optional, behind [ood-st] extra
    - `ood_distance = 1 - max(cosine_sim(input, ref) for ref in reference_inputs)`
    - _Reqs: 14.1, 14.3_

  - [ ] 4.2 Implement eval/calibration.py — bucket table load/apply
    - Load calibration table JSON from path referenced by RegistryRecord.lineage.calibration_ref
    - Map student's confidence_signal to bucket → return historical_accuracy as calibrated confidence
    - If calibration_ref missing or file unloadable: return confidence=0.0, ood_distance=1.0 (forces escalation)
    - _Reqs: 14.2, 14.5_

  - [ ] 4.3 Implement eval/assess.py — two-stage assessment
    - `assess_pre_call(input_text, reference_inputs, scorer)` → ood_distance (stage 1, pre-call)
    - `assess_post_call(confidence_signal, calibration_table)` → calibrated_confidence (stage 2, post-call)
    - `should_escalate(assessment, thresholds)` → bool (confidence < threshold OR ood_distance > threshold)
    - Zero LLM calls, never evaluates answer content (§10 res 5)
    - Eval is in-process library imported by sidecar (§10 res 17)
    - _Reqs: 14.1, 14.2, 14.4, 14.5_

  - [ ] 4.4 Implement eval/policy.py — escalation decision
    - `decide(assessment, grant_escalation)` → EscalationDecision
    - If tripwire fires + may_escalate=true + to_tiers non-empty → escalate to first in to_tiers
    - If tripwire fires + may_escalate=false OR to_tiers empty → halt step (denied), never serve student answer (§10 res 11)
    - _Reqs: 15.1, 15.3, 15.6_

  - [ ]* 4.5 Write property tests for eval (Properties 11, 17)
    - **Property 11: Tripwire Routing Decision** — tripwire fires + may_escalate → discard student, route to teacher; tripwire fires + !may_escalate → halt; no fire → serve student
    - **Property 17: Two-Stage Eval Assessment** — OOD = 1 - max(cosine_sim); calibrated confidence = bucket lookup; zero LLM calls; never evaluates content
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 14.1, 14.2, 14.4, 15.1, 15.3, 15.6**

  - [ ] 4.6 Wire eval into sidecar — replace eval stub with real eval
    - Import eval as in-process library (§10 res 17): sidecar imports eval module
    - Pre-call: compute ood_distance from input
    - Post-call: map student's confidence_signal → calibrated_confidence via calibration table
    - Tripwire fires: discard student answer, route to teacher (or halt if !may_escalate)
    - Emit escalation AuditEvent with decision.confidence, decision.ood_distance, student model_id (overruled), teacher model_id (answered)
    - _Reqs: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

  - [ ] 4.7 Write tripwire integration tests (§7.5, §7.6)
    - Test: canned calibration + reference inputs → routine prompt does NOT escalate
    - Test: OOD prompt DOES escalate; assert escalation event decision fields
    - Test: provider error → model_route event (failover); low confidence → escalation event — different event types
    - _Reqs: 15.1, 15.2, 15.4_

  - [ ] 4.8 Implement observability/offpath.py — off-path detection
    - `detect(event, known_grants, registry_ids)` → list of off_path_detected events
    - Conditions: missing/unknown grant_id → "no valid grant"; target outside grant scopes → "outside grant scope"; target not in registry → "unregistered target"
    - One off_path_detected event per matched condition (multiple conditions = multiple events)
    - _Reqs: 16.1, 16.2, 16.3, 16.4, 16.5_

  - [ ]* 4.9 Write property test for off-path detection (Property 13)
    - **Property 13: Off-Path Detection Flags Ungoverned Acts** — missing/unknown grant_id → "no valid grant"; target outside scopes → "outside grant scope"; target not in registry → "unregistered target"
    - Use Hypothesis with min 100 iterations
    - **Validates: Requirements 16.1, 16.2, 16.3**

  - [ ] 4.10 Implement observability/verify.py — chain verification CLI
    - `aifg audit verify [--streams-dir PATH]`
    - Recompute all hash chains across all streams
    - Return per-stream result: stream_id, pass/fail, first_failure_index
    - Empty stream → pass with count 0
    - _Reqs: 18.1, 18.2, 18.3_

  - [ ] 4.11 Write kill switch end-to-end test
    - Test: `aifg kill agent-a` → revoke all active grants + transition lifecycle → next sidecar call halts within poll interval → kill event emitted
    - Test: killed agent cannot obtain fresh grant (lifecycle non-grantable)
    - _Reqs: 7.1, 7.2, 7.4_

  - [ ] 4.12 Write tamper detection test
    - Test: flip one byte in an audit stream → `aifg audit verify` fails at correct index
    - _Reqs: 18.1, 18.2_

  - [ ] 4.13 Implement import-boundary check
    - Test/lint that enforces module isolation (§10 res 17)
    - Allowlist: {contracts, eval-from-gateway.ai_llm}; every other cross-module import forbidden
    - Run as part of pytest test suite
    - _Reqs: 19.1, 19.4_

  - [ ] 4.14 M4 Checkpoint — verify eval + observability
    - Verify: OOD input escalates and routine input doesn't (both asserted with canned table)
    - Verify: tamper test fails verification loudly (correct index)
    - Verify: kill test passes (revoke → halt → kill event)
    - Verify: run_demo extended with steps 6 (Edge: escalation), 10 (Caught: off-path), 11 (Killed), and the audit-verify half of step 12
    - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. M5 — Assembly (Part 12)

  - [ ] 5.1 Create demo/compose.yaml — Docker Compose topology
    - Services: registry-api, door, records-tool, hr-tool (same records_tool code, different config/credential), sidecar-a, sidecar-b, agent-a, agent-b
    - All use MockProvider, zero API keys
    - Health checks on each service (curl -f http://localhost:PORT/health)
    - Volume mounts: keys, calibration, data (audit streams)
    - Depends_on chains per topology diagram
    - _Reqs: 22.1, 22.5, 11.4_

  - [ ] 5.2 Implement observability/compliance.py — evidence bundle emitter
    - `aifg compliance emit [--start DT] [--end DT] [--output-dir PATH]`
    - Produce evidence.json (machine-readable) and evidence.md (human-readable)
    - Content: grants minted, escalations, approvals, model lineage, kill events, chain verification
    - Framework tags: NIST AI RMF, EU AI Act, ISO 42001 — metadata tags only, no legal assertion
    - _Reqs: 18.4, 18.5_

  - [ ] 5.3 Finalize demo/run_demo.py — full 12-step acceptance (§6)
    - The script exists since M1 and grew each milestone; this task finalizes numbering, --tamper, and exit codes
    - Execute all 12 scenario steps with numbered, printed pass/fail output:
      1. Seeds: register everything (incl. hr-tool), verify lineage
      2. Granted: alice authenticates (`aifg demo login alice`, demo IdP) → Door exchanges her token for a grant — request includes hr-tool, Door strips it (authority intersection visible in grant_minted)
      3. Denied: agent-a calls hr-tool anyway → MCP proxy denies (tool_call denied)
      4. Routine: student answers, metered
      5. Failover: scripted student 5xx on routine prompt → teacher answers → model_route event (availability)
      6. Edge: OOD → tripwire → teacher answers → escalation event (same teacher, different reason)
      7. Scoped: alice asks for r2 → stripped
      8. Delegated: a→b, chain grows, person preserved
      9. Held: record_write approval gate
      10. Caught: off-path call flagged
      11. Killed: kill agent-a → next call halts
      12. Proven: audit verify passes; compliance emit writes bundle
    - `--tamper` flag: flip one byte → verify fails with correct index
    - Exit 0 if all green, exit 1 if any fail
    - _Reqs: 22.2, 22.3, 22.5_

  - [ ] 5.4 Create CLIP-ON.md — attachment instructions
    - How to point agent's model base URL at a Routing_Sidecar instance
    - How to wrap existing tools as governed MCP servers behind MCP_Proxy
    - Grant transport: Authorization: Bearer (api-key slot, §10 res 10)
    - Obtaining/refreshing grant is the launcher's job
    - Worked example: attach a publicly available OpenAI-compatible agent (e.g., a LangChain/CrewAI quickstart agent) by setting base_url + api_key=grant — zero code changes; this doubles as the ROADMAP "confirm deployment shape against a real agent framework" check
    - Honest caveats: inbound wire format is OpenAI chat-completions only (agents hardwired to another format need an inbound adapter, out of scope); responses are non-streamed (§10 res 16); the agent's tools are governed only once wrapped as MCP servers — unwrapped direct-HTTP tools surface as off-path findings (allow-and-observe)
    - Identity provider mapping: the Door validates person tokens from your OIDC provider (Ping, Okta, Entra, any OIDC issuer) — issuer key/JWKS is configuration, not code; the demo's mock issuer swaps out for the real one. PEPs are untouched by this swap (they only ever see Door-signed grants)
    - Rollout posture per environment: **registration attaches at the actor's birth in every environment** (a dev agent is still SEEN — unregistered dev experiments are tomorrow's shadow agents); **enforcement attaches per environment by configuration** — dev typically observe/permissive (liberal grants, denies logged not enforced), UAT/prod enforced. Policy is data (registry records + grants), so environments differ by policy, not architecture. The M1→M5 build order doubles as the enterprise adoption path: see everything, then mediate, then evaluate and watch
    - _Reqs: 20.1, 20.2, 22.4_

  - [ ] 5.5 Write end-to-end demo integration test
    - Test: run all 10 demo steps programmatically (without Docker, using in-process services)
    - Assert: each step produces expected outcome
    - Test: --tamper mode detects corruption at correct index
    - Test: scoping — alice never receives r2 through any path (direct, delegated) (§7.7)
    - _Reqs: 22.2, 22.3, 13.2_

  - [ ] 5.6 M5 Checkpoint — verify assembly
    - Verify: fresh clone → docker compose up → run_demo.py prints all 10 steps green, no keys set
    - Verify: --tamper flips one byte, verification fails at correct index
    - Verify: compliance emit produces evidence bundle
    - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional (pure Hypothesis property suites) and can be deferred for faster MVP. Tests that implement BUILD-SPEC §7's testing requirements or that a milestone checkpoint verifies are NOT optional and carry no `*`
- Each task references specific requirements for traceability (Reqs: X.Y)
- Checkpoints ensure incremental validation at milestone boundaries
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- All tests run with MockProvider — zero network, zero API keys
- Eval is an in-process library, NOT a service (§10 res 17)
- The import-boundary allowlist is {contracts, eval-from-gateway.ai_llm}
- Python 3.11+ throughout; no second language anywhere (§5 rule 1)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.9"] },
    { "id": 2, "tasks": ["1.3", "1.5", "1.7", "1.16"] },
    { "id": 3, "tasks": ["1.4", "1.6", "1.8", "1.10"] },
    { "id": 4, "tasks": ["1.11", "1.12", "1.14", "1.17", "1.18"] },
    { "id": 5, "tasks": ["1.13", "1.15", "1.19", "1.20"] },
    { "id": 6, "tasks": ["1.21"] },
    { "id": 7, "tasks": ["1.22"] },
    { "id": 8, "tasks": ["2.1"] },
    { "id": 9, "tasks": ["2.2", "2.3", "2.4"] },
    { "id": 10, "tasks": ["2.5", "2.6", "2.7"] },
    { "id": 11, "tasks": ["2.8"] },
    { "id": 12, "tasks": ["3.1", "3.2", "3.3", "3.5"] },
    { "id": 13, "tasks": ["3.6", "3.9"] },
    { "id": 14, "tasks": ["3.4", "3.7", "3.8", "3.10"] },
    { "id": 15, "tasks": ["3.11"] },
    { "id": 16, "tasks": ["4.1", "4.2"] },
    { "id": 17, "tasks": ["4.3", "4.4"] },
    { "id": 18, "tasks": ["4.5", "4.6", "4.8", "4.10"] },
    { "id": 19, "tasks": ["4.7", "4.9", "4.11", "4.12", "4.13"] },
    { "id": 20, "tasks": ["4.14"] },
    { "id": 21, "tasks": ["5.1", "5.2", "5.4"] },
    { "id": 22, "tasks": ["5.3"] },
    { "id": 23, "tasks": ["5.5"] },
    { "id": 24, "tasks": ["5.6"] }
  ]
}
```
