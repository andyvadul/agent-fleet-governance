# Requirements Document

## Introduction

A pluggable governance layer for a fleet of AI agents — a reference implementation. The layer attaches from outside an agent (no agent code changes) and answers provably: which agents exist, what may each touch, which model answered each step, on whose behalf, at what cost, and what did the agent actually do. The system comprises contracts (schemas + Pydantic bindings), a registry, a three-lane gateway (MCP proxy, A2A broker, routing sidecar), an eval/escalation tripwire, and an observability module — all connected only through shared contract schemas.

## Glossary

- **Governance_Layer**: The pluggable system that attaches to AI agents from outside, providing authorization, routing, metering, escalation, and audit without modifying agent code.
- **Contract**: One of three JSON Schema definitions (Grant, AuditEvent, RegistryRecord) that serve as the sole integration interface between modules.
- **Grant**: A short-lived, scoped authority token minted by the Door and validated locally by every Policy Enforcement Point. Carries the initiating person end-to-end.
- **AuditEvent**: A hash-chained record of a governed act (tool call, A2A hop, model route, escalation, approval, kill, registration change, off-path detection, guardrail trigger).
- **RegistryRecord**: A single record shape for agents, tools, and models carrying governance attributes (authority, lineage, risk tier, owner, lifecycle, surfaces, visibility).
- **Registry**: The SQLite-backed store of all RegistryRecords, serving as the source of truth for the fleet estate.
- **Door**: The control plane (Policy Decision Point) that authenticates requests, reads the Registry, and mints signed Grants. Composes grant scopes from the agent record's authority block. Off the hot path.
- **Routing_Sidecar**: The data plane (Policy Enforcement Point) that rides beside each agent, validates Grants locally, routes model calls, meters tokens, and applies eval tripwire hooks. In the hot path.
- **MCP_Proxy**: Lane 1 Policy Enforcement Point that validates Grants, injects credentials, forwards tool calls to MCP servers, and audits.
- **A2A_Broker**: Lane 2 Policy Enforcement Point that provides registry-backed discovery, invokes target agents with delegation chain appended, and preserves person identity across hops.
- **Tripwire**: The eval subsystem (assess + should_escalate) that judges the input via calibrated confidence and out-of-distribution distance — never the answer. Not intelligent, purely measurement-based.
- **Escalation**: The act of routing a step from a student model to a teacher model when the tripwire fires, recorded as an audit event with decision signals.
- **Person**: The initiating human on whose behalf work is done. Person identity is never replaced by agent identity anywhere in the system.
- **Delegation_Chain**: The ordered list of A2A hops a Grant has traveled, recording from_agent, to_agent, and timestamp. The person never changes down the chain.
- **Kill_Switch**: The mechanism by which the Door adds grants to a revocation list, polled by PEPs at a 2-second interval, causing immediate halt on match.
- **ModelProvider**: The protocol interface for model interactions. MockProvider enables fully offline demo; LiteLLMProvider (library mode only) adapts real providers.
- **Lifecycle**: The state machine for registry records (registered, promoted, deprecated, decommissioned, rolled_back). The Door refuses grants to records not in a grantable state.
- **Off_Path_Detection**: Observability capability that flags acts with no grant, acts outside grant scope, or acts targeting unregistered entities.
- **Fleet_View**: Aggregate observability across all agents showing per-agent spend, value, escalations, and alerts.
- **PEP**: Policy Enforcement Point — any component that validates Grants locally and enforces policy (MCP_Proxy, A2A_Broker, Routing_Sidecar).
- **PDP**: Policy Decision Point — the Door, which makes authorization decisions and mints Grants.
- **Canonical_JSON**: The deterministic JSON serialization format (sort_keys=True, separators=(",",":")) used for hashing audit events.
- **Scoping_Middleware**: Data-scoping enforcement that bounds agent responses to what the person's entitlements allow.
- **Authority**: The standing authority block on a RegistryRecord ({tools, agents, model_tiers}) — the ceiling of what the Door may grant. Grant scopes are the intersection of the request and this block.
- **Visibility**: An optional field on RegistryRecord ("shared" or a team id) controlling discovery scope. Absent = discoverable everywhere.
- **IdP**: The identity provider that establishes who the person is. The Door validates a person's IdP-issued token at mint time (token exchange) and sets Grant.person.id from its subject claim. Demo: a mock issuer keypair via `aifg demo login`. PEPs never receive or validate IdP tokens — person identity reaches them only inside Door-signed Grants.

## Requirements

### Requirement 1: Contract Schema Validation

**User Story:** As a module developer, I want Pydantic bindings validated against JSON Schemas, so that all modules share a single source of truth for data structures.

#### Acceptance Criteria

1. THE Contract_Module SHALL provide Pydantic v2 model classes for Grant, AuditEvent, and RegistryRecord generated from their respective JSON Schema files.
2. WHEN a Pydantic model instance is serialized via its JSON serialization method, THE Contract_Module SHALL produce a JSON string that validates against the corresponding JSON Schema without errors.
3. WHEN a JSON document contains fields not defined in the schema, THE Contract_Module SHALL raise a validation error indicating each unexpected field name.
4. WHEN a JSON document is missing a required field, THE Contract_Module SHALL raise a validation error identifying the missing field by name.
5. WHEN a JSON document supplies a value whose type does not match the schema-defined type for that field, THE Contract_Module SHALL raise a validation error identifying the field and the expected type.
6. THE Contract_Module SHALL enforce additive-only schema evolution by accepting documents that omit any optional field defined in the schema without raising a validation error.
7. WHEN a valid JSON document is parsed into a Pydantic model and then serialized back to JSON, THE Contract_Module SHALL produce output that still validates against the corresponding JSON Schema (round-trip property).

### Requirement 2: Hash-Chained Audit Stream

**User Story:** As an auditor, I want tamper-evident audit trails, so that I can detect if any event in the history has been modified.

#### Acceptance Criteria

1. WHEN an AuditEvent is appended to a stream, THE Chain_Module SHALL compute its hash as SHA-256 hex over the Canonical_JSON of the event excluding only the hash field; prev_hash is a field inside that JSON and is hashed once as part of the canonical representation — no separate concatenation of prev_hash bytes.
2. WHEN the first AuditEvent is appended to a stream, THE Chain_Module SHALL set prev_hash to an empty string.
3. WHEN a chain verification is requested and all recomputed hashes match their stored values, THE Chain_Module SHALL return a passing result indicating the total number of events verified.
4. WHEN a chain verification is requested and a recomputed hash diverges from the stored hash, THE Chain_Module SHALL return a failing result identifying the zero-based index of the first divergent event.
5. WHEN a chain verification is requested on a stream containing zero events, THE Chain_Module SHALL return a passing result with a verified count of zero.
6. FOR ALL AuditEvent sequences, THE Chain_Module SHALL satisfy the round-trip property: appending N events (where N is between 1 and 10,000) then verifying SHALL produce a passing result, and altering any field value of any single stored event (excluding the hash field itself) SHALL cause verification to fail at that event's index.

### Requirement 3: Grant Signing and Local Validation

**User Story:** As a PEP operator, I want to validate grants locally without contacting the Door, so that per-request latency is not affected by control plane availability.

#### Acceptance Criteria

1. WHEN the Door mints a Grant, THE Signing_Module SHALL produce an Ed25519 signature over the Grant's Canonical_JSON (excluding the signature field) and attach it to the Grant.
2. WHEN a PEP starts, THE PEP SHALL load the Door's Ed25519 public key from local configuration so that subsequent signature validations require no network call to the Door.
3. WHEN a PEP receives a Grant, THE PEP SHALL validate the Ed25519 signature against the locally-held public key and reject the Grant with a denied outcome if the signature does not verify against the Grant's Canonical_JSON content.
4. WHEN a Grant's expires_at timestamp is earlier than the PEP's current UTC clock minus a maximum clock skew tolerance of 5 seconds, THE PEP SHALL reject the Grant with a denied outcome.
5. WHEN a PEP rejects a Grant (invalid signature or expired), THE PEP SHALL emit an AuditEvent recording the grant_id, rejection reason, and denied outcome.

### Requirement 4: Registry Lifecycle Management

**User Story:** As a fleet operator, I want to register agents, tools, and models with lifecycle states, so that I can control which actors are eligible for governance grants.

#### Acceptance Criteria

1. WHEN a RegistryRecord is submitted with kind agent, tool, or model and a record_id that does not already exist, THE Registry SHALL store the record and set lifecycle to registered.
2. WHEN a get request is made with a record_id that exists in the Registry, THE Registry SHALL return the complete RegistryRecord.
3. WHEN a deactivate request is made for a record_id that exists in the Registry, THE Registry SHALL transition the record lifecycle to decommissioned.
4. THE Registry SHALL emit a registration_change AuditEvent for every mutation (register, promote, deprecate, decommission, roll_back), including the record_id and the before and after lifecycle states.
5. WHEN a lineage query is made for a record_id whose kind is model, THE Registry SHALL return the lineage chain including teacher_id, training_run, evals, and calibration_ref by walking teacher references up to a maximum depth of 10 levels.
6. WHEN a discover query is made with a scope parameter, THE Registry SHALL return only records whose visibility field matches: records with visibility equal to the requested scope, plus records with no visibility field set (absent = discoverable everywhere), returning an empty list if no records match either criterion.
7. IF a RegistryRecord is submitted with a record_id that already exists in the Registry, THEN THE Registry SHALL reject the submission with an error indicating a duplicate record.
8. IF a get or deactivate request is made with a record_id that does not exist in the Registry, THEN THE Registry SHALL return an error indicating the record was not found.
9. IF a lifecycle transition is requested that is not a valid transition from the record's current lifecycle state, THEN THE Registry SHALL reject the request with an error indicating the invalid transition. The pinned transition graph is: registered→promoted; promoted→deprecated→decommissioned; promoted→rolled_back→(promoted|decommissioned); registered→decommissioned. Grantable states: registered, promoted.

### Requirement 5: Registry Synchronization

**User Story:** As a fleet operator, I want the registry to reconcile with external vendor registries, so that a single neutral store stays current across sources.

#### Acceptance Criteria

1. WHEN the sync loop runs, THE Registry_Sync SHALL compare records between the local Registry and the MockVendorRegistry using record_id as the join key, copying any record that exists in one store but not the other into the missing store.
2. WHEN a record with the same record_id exists in both stores and any field value differs, THE Registry_Sync SHALL resolve the conflict using last-writer-wins based on updated_at timestamps, overwriting the older record with the newer one.
3. IF the updated_at timestamps of two conflicting records are equal, THEN THE Registry_Sync SHALL prefer the local Registry copy as the tiebreaker.
4. WHEN a sync conflict is resolved, THE Registry_Sync SHALL emit a registration_change AuditEvent containing the record_id, the winning source (local or vendor), and the previous and new updated_at values.
5. IF the MockVendorRegistry is unreachable during a sync attempt, THEN THE Registry_Sync SHALL skip the sync cycle, leave local records unchanged, and emit an AuditEvent recording the failure.
6. FOR ALL sync operations, changing a record on either side and running a single reconcile cycle SHALL cause both stores to hold identical records for every shared record_id (round-trip property).

### Requirement 6: Door Grant Minting

**User Story:** As a person initiating agent work, I want the Door to mint scoped grants composed from registry records, so that agents receive only the authority their records allow.

#### Acceptance Criteria

1. WHEN a grant request is made for a person and agent, THE Door SHALL read the agent's RegistryRecord and compose a Grant whose scopes (tools, agents, model_tiers) are the intersection of the requested scopes and the agent's authority block (authority.tools, authority.agents, authority.model_tiers). The surfaces field is observability metadata and SHALL NOT be used as an authorization input.
2. IF a grant request targets an agent whose record_id is not found in the Registry, THEN THE Door SHALL deny the request and emit a grant_denied AuditEvent with the reason indicating an unregistered agent.
3. IF a grant request targets an agent whose lifecycle is not registered or promoted, THEN THE Door SHALL deny the request and emit a grant_denied AuditEvent with the reason indicating a non-grantable lifecycle state.
4. WHEN a Grant is minted, THE Door SHALL set expires_at to 15 minutes after issued_at by default, configurable per policy between 1 minute and 60 minutes.
5. WHEN a Grant is minted, THE Door SHALL set the budget ceiling from the policy-defined token budget for the agent's risk_tier, where higher risk_tier values receive lower budget ceilings.
6. WHEN a Grant is successfully minted, THE Door SHALL emit a grant_minted AuditEvent and sign the Grant with the Door's Ed25519 private key.
7. WHEN a grant request includes scopes not present in the agent's RegistryRecord authority block, THE Door SHALL mint the Grant containing only the intersection of requested scopes and the authority block, discarding any entries not in authority.
8. WHEN a grant request is made, THE Door SHALL require a person identity token issued by the configured identity provider, validate its signature and expiry against the configured issuer key, and set the Grant's person.id to the token's subject claim.
9. IF the person identity token is missing, expired, or fails signature validation, THEN THE Door SHALL deny the grant request and emit a grant_denied AuditEvent with a reason indicating identity validation failure.
10. THE PEPs SHALL never receive or validate identity-provider tokens; person identity SHALL reach PEPs only inside Door-signed Grants.

### Requirement 7: Grant Revocation and Kill Switch

**User Story:** As a fleet operator, I want to revoke grants immediately when an agent must be stopped, so that enforcement points halt the agent within a bounded interval.

#### Acceptance Criteria

1. WHEN a revoke command is issued for a grant_id, THE Door SHALL add the grant_id to the revocation list and emit a kill AuditEvent recording the revoked grant_id.
2. WHEN a kill command is issued for an agent_id, THE Door SHALL add all active grants (grants whose expires_at is in the future and are not already on the revocation list) for that agent to the revocation list, transition the agent's registry record out of grantable lifecycle states (so the killed agent cannot obtain a fresh grant), and emit a kill AuditEvent recording the agent_id and the list of revoked grant_ids.
3. THE PEP SHALL poll the Door's revocation endpoint at a 2-second interval using ETag-based conditional requests.
4. WHEN a PEP detects that its current Grant appears on the revocation list, THE PEP SHALL stop executing the current operation, reject any subsequent requests using the revoked Grant with a denied outcome, and emit a kill AuditEvent carrying the grant_id, agent_id, and person_id.
5. WHEN a Grant's expires_at has passed, THE PEP SHALL reject it regardless of revocation list state, bounding revocation lag to the Grant's remaining lifetime.
6. IF the Door's revocation endpoint is unreachable, THEN THE PEP SHALL continue serving requests using the last-known revocation list until the Grant's expiry — expiry is the designed bound on revocation lag and PEP validation must function with the Door process dead.

### Requirement 8: MCP Proxy (Lane 1)

**User Story:** As an agent calling a tool, I want the MCP proxy to validate my grant, inject credentials, and audit the call, so that tools are accessed only through governed paths.

#### Acceptance Criteria

1. WHEN a tool call arrives at the MCP_Proxy, THE MCP_Proxy SHALL validate the Grant's signature and expiry locally without contacting the Door.
2. IF the requested tool is not listed in the Grant's scopes.tools array, THEN THE MCP_Proxy SHALL deny the call and emit a tool_call AuditEvent with outcome denied.
3. IF the Grant is valid and the tool is in scope, THEN THE MCP_Proxy SHALL retrieve the credential mapped to the target MCP server identifier from the local vault and forward the request to that MCP server.
4. WHEN a tool call completes (whether the target MCP server returns a success or an error response), THE MCP_Proxy SHALL emit a tool_call AuditEvent carrying agent_id, person_id from the Grant, and the outcome (allowed or failed, per the decision.outcome enum).
5. IF the Grant's escalation.requires_human list includes the MCP method name (action class, e.g. record_write) of the tool call, THEN THE MCP_Proxy SHALL hold the call, emit a human_approval AuditEvent with pending status, and wait for explicit approval for a maximum of 5 minutes before denying the call with a timeout outcome. Note: scopes.tools holds MCP server ids; requires_human holds method names on those servers.
6. WHEN an approval command is issued for a held call's event_id, THE MCP_Proxy SHALL release the call and emit a human_approval AuditEvent with outcome approved.
7. WHEN a denial command is issued for a held call's event_id, THE MCP_Proxy SHALL reject the held call and emit a human_approval AuditEvent with outcome denied.
8. IF the target MCP server returns a connection error or does not respond within 30 seconds, THEN THE MCP_Proxy SHALL deny the call and emit a tool_call AuditEvent with outcome failed indicating the failure reason.

### Requirement 9: A2A Broker (Lane 2)

**User Story:** As an agent delegating work to another agent, I want the A2A broker to preserve person identity across the hop, so that delegation never launders authority.

#### Acceptance Criteria

1. WHEN a discover request is made, THE A2A_Broker SHALL query the Registry and return only agents in a grantable lifecycle state (registered or promoted) whose capabilities match the requested capability and whose visibility matches the requested scope or is absent (absent = discoverable everywhere, per Requirement 4.6).
2. WHEN an invoke request is made from agent A to agent B, THE A2A_Broker SHALL validate the Grant's signature and expiry locally, then call the Door's delegate endpoint. The Door verifies the presented grant, appends exactly one entry to the delegation_chain containing from_agent, to_agent, and the current timestamp, re-signs the grant, and returns the delegated grant. The broker SHALL NOT modify the delegation_chain itself (doing so would invalidate the Ed25519 signature). Maximum delegation_chain depth is 5 hops.
3. WHEN an invoke request is made, THE A2A_Broker SHALL preserve the Grant's person field unchanged so that agent B acts on behalf of the same human as agent A.
4. WHEN an invoke completes successfully, THE A2A_Broker SHALL emit an a2a_hop AuditEvent carrying the person_id from the original Grant.
5. WHEN agent B makes subsequent tool calls using the delegated Grant, THE MCP_Proxy SHALL enforce person_id from the original Grant for data-scoping decisions.
6. IF the Grant's signature or expiry validation fails on an invoke request, THEN THE A2A_Broker SHALL deny the invoke and emit an a2a_hop AuditEvent with outcome denied.
7. IF the delegation_chain depth would exceed 5 hops, THEN THE A2A_Broker SHALL deny the invoke and emit an a2a_hop AuditEvent with outcome denied and reason indicating maximum delegation depth reached.
8. IF the target agent cannot be reached or returns an error during invoke, THEN THE A2A_Broker SHALL emit an a2a_hop AuditEvent with outcome failed and return an error indication to the calling agent with the original grant untouched (the delegation_chain is not modified on failure since the Door was either not called or the delegated grant is discarded).

### Requirement 10: Routing Sidecar (Lane 3)

**User Story:** As an agent calling a model, I want the routing sidecar to provide an OpenAI-compatible endpoint that handles routing, failover, and metering transparently, so that I only need to point at a base URL.

#### Acceptance Criteria

1. THE Routing_Sidecar SHALL expose an OpenAI-compatible /v1/chat/completions endpoint that agents call as their model endpoint, accepting at minimum the messages, model (optional, overridden by routing), and stream fields. Streaming is not implemented — the endpoint accepts the stream field and always returns a non-streamed response.
2. WHEN a request arrives, THE Routing_Sidecar SHALL validate the Grant locally (signature + expiry + scope) before processing.
3. IF Grant validation fails (invalid signature, expired, or requested model tier outside scopes.model_tiers), THEN THE Routing_Sidecar SHALL reject the request with a denied outcome and emit a model_route AuditEvent with outcome denied and the denial reason.
4. WHEN a request is validated, THE Routing_Sidecar SHALL select a model within the Grant's scopes.model_tiers using the routing table derived from RegistryRecords (student as default).
5. IF a provider returns an HTTP 5xx error or the request exceeds a 30-second timeout for the selected model, THEN THE Routing_Sidecar SHALL failover to the remaining models in scopes.model_tiers first, then escalation.to_tiers as last resort, emitting a model_route AuditEvent (never an escalation event, even when failover lands on the teacher) recording the failover, attempting at most 3 provider calls per request.
6. IF all tiers within the Grant's scopes.model_tiers and escalation.to_tiers have been attempted and all have failed, THEN THE Routing_Sidecar SHALL return an error response to the agent indicating no model available and emit a model_route AuditEvent with outcome failed.
7. WHEN a request completes successfully, THE Routing_Sidecar SHALL meter the token counts (input and output) and emit a model_route AuditEvent with agent_id, person_id, model_id, and token counts.
8. THE Routing_Sidecar SHALL stream audit events asynchronously via a background queue, never blocking the response on audit I/O.

### Requirement 11: Model Provider Abstraction

**User Story:** As a deployer, I want the system to run fully offline with zero API keys via MockProvider, so that the demo and tests require no external dependencies.

#### Acceptance Criteria

1. THE Routing_Sidecar SHALL route all model calls through a ModelProvider protocol interface that exposes a single completion method accepting messages and model identifier, and returning a response containing content and token usage counts.
2. THE MockProvider SHALL respond to all inference requests with deterministic mock responses (identical input messages produce byte-identical output on every invocation), requiring zero API keys or network access, and SHALL include valid token usage counts in every response so that metering functions correctly.
3. WHERE the LiteLLMProvider is configured, THE Routing_Sidecar SHALL use litellm.completion() as a library call, never deploying LiteLLM as a server.
4. WHEN docker compose up is executed with default configuration, THE Demo SHALL run all scenarios end-to-end using MockProvider with zero API keys set.
5. THE Routing_Sidecar SHALL select the active ModelProvider implementation based on a provider configuration value, defaulting to MockProvider when no provider is specified.
6. IF a provider configuration value references an unknown or unsupported provider name, THEN THE Routing_Sidecar SHALL fail to start and report an error message indicating the invalid provider name.

### Requirement 12: Guardrails Middleware

**User Story:** As a fleet operator, I want inbound and outbound content filtering on the model lane, so that governed responses comply with policy constraints.

#### Acceptance Criteria

1. WHEN a request arrives at the Routing_Sidecar, THE Guardrails_Module SHALL evaluate all configured inbound guardrail rules (each rule being a regex pattern paired with an action of "deny" or "filter") against the request content before routing to a model.
2. WHEN a model response is received, THE Guardrails_Module SHALL evaluate all configured outbound guardrail rules against the response content before returning to the agent.
3. IF an inbound guardrail rule with action "deny" matches, THEN THE Guardrails_Module SHALL reject the request, return an error response indicating the request was blocked by policy, and emit a guardrail_triggered AuditEvent with decision.outcome set to "denied" and decision.reason identifying the matched rule.
4. IF an outbound guardrail rule with action "filter" matches, THEN THE Guardrails_Module SHALL redact the matching content from the response and emit a guardrail_triggered AuditEvent with decision.outcome set to "allowed" and decision.reason identifying the matched rule and redaction applied.
5. IF no guardrail rule matches the content, THEN THE Guardrails_Module SHALL pass the content through unmodified without emitting a guardrail_triggered event.
6. THE Guardrails_Module SHALL implement the Guardrail protocol (a callable interface accepting content and returning a pass/deny/filter decision) with regex-based reference implementations for both inbound and outbound filtering.
7. WHEN a guardrail_triggered AuditEvent is emitted, THE Guardrails_Module SHALL set the lane field to "ai-llm" and include agent_id and person_id from the Grant.

### Requirement 13: Data Scoping Middleware

**User Story:** As a person whose data is being accessed, I want the system to bound agent responses to my entitlements, so that agents never return data I am not entitled to see.

#### Acceptance Criteria

1. WHEN a model or tool response contains content tagged with record identifiers, THE Scoping_Middleware SHALL resolve the person's entitlements via the Grant's person.entitlements_ref and filter the response to include only records the person is entitled to see.
2. WHEN a person is entitled to record r1 only and the response contains record r2, THE Scoping_Middleware SHALL remove r2 from the response content and leave r1 intact.
3. WHEN content is partially redacted by scoping (some records stripped, others passed through), THE Scoping_Middleware SHALL emit a guardrail_triggered AuditEvent with lane "ai-llm", decision.outcome "allowed", and detail containing the record identifiers that were redacted and the person_id whose entitlements were enforced.
4. WHEN a delegated Grant reaches agent B (whose operator has broader entitlements), THE Scoping_Middleware SHALL enforce the original person's entitlements resolved from the Grant's person.entitlements_ref, not the operator's entitlements.
5. IF the person.entitlements_ref in the Grant cannot be resolved (missing or lookup failure), THEN THE Scoping_Middleware SHALL deny the entire response and emit a guardrail_triggered AuditEvent with decision.outcome "denied" and decision.reason indicating the entitlements lookup failure.
6. WHEN response content contains no record identifiers (untagged content), THE Scoping_Middleware SHALL pass the content through unmodified without redaction.

### Requirement 14: Calibrated Confidence Assessment

**User Story:** As a fleet operator, I want the system to assess whether a student model is competent for each input, so that incompetent responses are caught before delivery.

#### Acceptance Criteria

1. WHEN an input is assessed pre-call, THE Eval_Module SHALL compute an out-of-distribution distance as 1 minus the maximum cosine similarity between the input and the reference inputs stored in the calibration table, returning an ood_distance value in the range 0.0 to 1.0 inclusive, where higher values indicate greater distance from the training distribution (HashingVectorizer as default scorer).
2. WHEN the student model returns its response with a self-reported confidence signal, THE Eval_Module SHALL look up the calibrated confidence from the calibration table (JSON file referenced by the model's RegistryRecord calibration_ref), which maps the student's reported signal to historical accuracy, returning a confidence value in the range 0.0 to 1.0 inclusive.
3. WHERE the optional ood-st extra is installed, THE Eval_Module SHALL use SentenceTransformerScorer for OOD distance computation.
4. THE Eval_Module SHALL return an Assessment containing confidence and ood_distance values without making any additional LLM call on the hot path and without evaluating answer content — it reads the input's statistics and the student's self-reported signal, nothing else.
5. IF the calibration_ref is missing from the model's RegistryRecord or the referenced calibration file cannot be loaded, THEN THE Eval_Module SHALL return an Assessment with confidence set to 0.0 and ood_distance set to 1.0, causing the escalation policy to trigger.

### Requirement 15: Escalation Policy

**User Story:** As a fleet operator, I want low-confidence or out-of-distribution inputs to escalate from student to teacher, so that the fleet stays safe at the edges of model competence.

#### Acceptance Criteria

1. WHEN the Tripwire fires (assessment confidence is below the threshold or ood_distance exceeds the threshold defined in the model's calibration table), THE Routing_Sidecar SHALL discard the student's answer before anything acts on it and route the request to the first available model in the Grant's escalation.to_tiers list (ordered highest-capability first).
2. WHEN an escalation occurs, THE Routing_Sidecar SHALL emit an escalation AuditEvent with decision.confidence, decision.ood_distance, the student model_id (overruled), and the teacher model_id (answered).
3. WHEN an input is assessed and the Tripwire does not fire (confidence at or above threshold and ood_distance at or below threshold), THE Routing_Sidecar SHALL serve the student model's response without escalation.
4. WHEN a provider error triggers failover to a higher tier, THE Routing_Sidecar SHALL emit a model_route AuditEvent (not an escalation event), distinguishing availability failover from safety escalation.
5. IF all models in the Grant's escalation.to_tiers list return provider errors during escalation, THEN THE Routing_Sidecar SHALL deny the request with an error response indicating no escalation target is available and emit an escalation AuditEvent with outcome denied.
6. IF the Tripwire fires and the Grant's escalation.may_escalate is false or escalation.to_tiers is empty, THEN THE Routing_Sidecar SHALL halt the step with a denied outcome and emit an audit event carrying both signals (confidence and ood_distance) — it SHALL NOT serve the student's answer.

### Requirement 16: Off-Path Detection

**User Story:** As a fleet operator, I want to detect when agents act outside governed paths, so that ungoverned behavior is visible even when not blocked.

#### Acceptance Criteria

1. WHEN an audit event has a missing grant_id or a grant_id that does not match any non-expired, non-revoked Grant known to the system, THE Off_Path_Detector SHALL flag the event as off-path with reason "no valid grant."
2. WHEN an audit event records a tool call targeting a tool not listed in the Grant's scopes.tools array or a model call targeting a model not listed in the Grant's scopes.model_tiers, THE Off_Path_Detector SHALL flag the event as off-path with reason "outside grant scope."
3. WHEN an audit event references a target (agent, tool, or model) whose record_id is not present in the Registry, THE Off_Path_Detector SHALL flag the event as off-path with reason "unregistered target."
4. WHEN an off-path event is detected, THE Off_Path_Detector SHALL emit an off_path_detected AuditEvent carrying the original event's event_id, the agent_id, person_id, and the off-path reason, and this event SHALL be included in Fleet_View query results. The demo's off-path trigger is a direct, ungoverned call to the records-tool that bypasses the MCP proxy; the demo tool server logs the no-grant access as an event with no grant_id, which the detector flags as "no valid grant." There is no sidecar egress log — the sidecar does not observe the agent's raw network traffic.
5. WHEN a single audit event matches multiple off-path conditions, THE Off_Path_Detector SHALL emit one off_path_detected AuditEvent per matched condition.

### Requirement 17: Fleet View Aggregation

**User Story:** As a fleet operator, I want an aggregate view of all agent activity, so that I can observe the estate as a whole rather than one trace at a time.

#### Acceptance Criteria

1. WHEN a fleet_view query is made with a time window (start and end timestamps), THE Fleet_View_Module SHALL aggregate per-agent spend by summing token counts (input and output) grouped by agent_id and person_id from model_route AuditEvents within the window.
2. WHEN a fleet_view query is made with a time window, THE Fleet_View_Module SHALL include escalation counts per agent by counting escalation AuditEvents grouped by agent_id within the window.
3. WHEN a fleet_view query is made with a time window, THE Fleet_View_Module SHALL include off-path alert counts per agent by counting off_path_detected AuditEvents grouped by agent_id within the window.
4. WHEN a kill AuditEvent has occurred within the queried time window, THE Fleet_View_Module SHALL include the kill event (agent_id, timestamp, and grant_id) in that agent's alerts list.
5. IF a fleet_view query specifies a time window where the start timestamp is after the end timestamp, THEN THE Fleet_View_Module SHALL reject the query with an error indicating an invalid time window.
6. WHEN no AuditEvents exist for a given agent within the queried time window, THE Fleet_View_Module SHALL return zero counts for spend, escalations, and off-path alerts for that agent rather than omitting the agent from results.
7. WHEN AuditEvents of any type within the window carry a detail.value object (e.g. a tool_call completion recording a resolved ticket), THE Fleet_View_Module SHALL aggregate value per agent alongside spend, returning zero or absent when no value signals exist.

### Requirement 18: Audit Verification and Compliance

**User Story:** As a compliance officer, I want to verify audit chain integrity and emit evidence bundles, so that governance claims are provable against framework requirements.

#### Acceptance Criteria

1. WHEN an audit verify command is executed, THE Verify_Module SHALL recompute all hash chains across all streams and return a per-stream result containing stream_id, pass or fail status, and the first failing index for each stream that fails.
2. IF any event in a stream has been tampered with (any byte changed), THEN THE Verify_Module SHALL detect the tampering and report failure at the tampered event's index position.
3. IF an audit verify command is executed on a stream containing zero events, THEN THE Verify_Module SHALL report that stream as pass (an empty chain is trivially valid).
4. WHEN a compliance emit command is executed with a time window parameter, THE Compliance_Module SHALL produce an evidence bundle (JSON and Markdown) containing all grants minted, escalations, approvals, model lineage (teacher_id chain from RegistryRecords), and chain-verification results that fall within the specified time window.
5. THE Compliance_Module SHALL annotate each evidence item with one or more framework identifiers (NIST AI RMF, EU AI Act, ISO 42001) as metadata tags indicating relevance to that framework's governance area, without asserting legal compliance or certification status.

### Requirement 19: Module Isolation

**User Story:** As an architect, I want modules to communicate only through contracts and HTTP, so that the governance layer remains composable and each module is independently replaceable.

#### Acceptance Criteria

1. THE Governance_Layer SHALL enforce that no module (registry, gateway, eval, observability) imports another module's Python packages — each module's import statements SHALL reference only the Contract_Module and third-party libraries, with one exception: the gateway module may additionally import the eval module as an in-process library (eval is not a service). Note: the shared grant-validation helper (signature + expiry + scope checking) lives in contracts.signing.validate and is imported by all PEPs — this is within the allowed import boundary.
2. THE Governance_Layer SHALL use the three Contract schemas (Grant, AuditEvent, RegistryRecord) as the sole structured data format in HTTP request and response bodies exchanged between modules.
3. THE Governance_Layer SHALL implement cross-module communication exclusively via HTTP; shared in-process imports SHALL be limited to the Contract_Module (schemas and Pydantic bindings) and the eval module as imported by the gateway (§10 res 17).
4. WHEN a module's test suite is executed, THE build system SHALL include an import-boundary check that fails if any module-level import references another module's package, with an allowlist of exactly {Contract_Module from anywhere, eval from gateway} (§10 res 17).
5. WHEN a module is replaced with an alternative implementation that conforms to the same HTTP endpoints and Contract schemas, THE Governance_Layer SHALL continue to function without changes to any other module.

### Requirement 20: Non-Invasive Agent Attachment

**User Story:** As an agent developer, I want to attach governance without modifying my agent code, so that existing agents gain governance by configuration alone.

#### Acceptance Criteria

1. THE Governance_Layer SHALL attach to an agent solely by configuring the agent's model base URL (environment variable or config file) to point at a Routing_Sidecar instance, requiring no governance-specific headers, SDK imports, or request format changes from the agent. The grant travels as the standard Authorization: Bearer value — the api-key slot every OpenAI-compatible client already has. Obtaining/refreshing the grant is the launcher's job (documented in CLIP-ON.md).
2. THE Governance_Layer SHALL attach tool governance solely by wrapping existing tools as governed MCP servers behind the MCP_Proxy, preserving the original tool interface so that the agent's tool call format remains unchanged.
3. THE Governance_Layer SHALL require no agent framework plugin, SDK import inside agent code, or agent rewrite.
4. THE Demo agents SHALL be Python scripts that import only standard library and generic HTTP client libraries (no imports from governance layer modules), call HTTP endpoints, and contain no governance-specific data structures or contract types.
5. IF the Routing_Sidecar is unreachable when an agent makes a model call, THEN THE agent SHALL receive a connection error from its HTTP client, ensuring governance is never silently bypassed.
6. WHEN governance is attached via configuration, THE Routing_Sidecar SHALL emit model_route AuditEvents for every routed request, providing observable proof that governance is active without requiring agent-side instrumentation.

### Requirement 21: Person Identity Preservation

**User Story:** As a compliance officer, I want person identity carried through every lane, hop, and audit event, so that "on whose behalf" is always answerable.

#### Acceptance Criteria

1. WHEN a Grant is minted, THE Door SHALL set the person field with the initiating human's stable identifier (a non-empty string that remains constant across sessions and is never reassigned to a different human).
2. WHEN agent A delegates to agent B via the A2A_Broker, THE A2A_Broker SHALL preserve person.id unchanged (byte-for-byte equal to the original Grant's person.id) in the delegated Grant, regardless of delegation_chain depth.
3. WHEN agent B makes tool calls using a delegated Grant, THE MCP_Proxy SHALL record person_id from the original Grant in all AuditEvents.
4. WHEN a model request completes through the Routing_Sidecar using a delegated or direct Grant, THE Routing_Sidecar SHALL record person_id from the Grant in the model_route AuditEvent.
5. IF a Grant arrives at any PEP with a missing, empty, or null person field, THEN THE PEP SHALL reject the request with a denied outcome and emit an AuditEvent indicating missing person identity.
6. THE Governance_Layer SHALL record person_id (never agent_id alone) as the accountable identity in every AuditEvent that represents a governed act, such that querying any AuditEvent's person_id field returns the initiating human's identifier.

### Requirement 22: Demo End-to-End Scenario

**User Story:** As a reviewer, I want a complete demo runnable with docker compose and zero API keys, so that I can verify all governance behaviors in a single execution.

#### Acceptance Criteria

1. WHEN docker compose up is executed from a fresh clone, THE Demo SHALL start all services (registry-api, door, records-tool, hr-tool, sidecars, agents) using MockProvider with zero API keys, with each service reporting healthy via Docker health checks within 60 seconds of container start.
2. WHEN run_demo.py is executed, THE Demo SHALL execute all twelve scenario steps (seeds, grant-with-authority-strip, denied tool call, routine, availability failover, edge/escalation, scoping, delegation, approval hold, off-path, kill, verification+compliance), print pass or fail for each step to stdout, and exit with code 0 if all steps pass or code 1 if any step fails. The grant step SHALL request hr-tool and verify the Door strips it (authority intersection); the denied step SHALL verify the MCP proxy rejects agent-a's hr-tool call with outcome denied; the failover step SHALL use a scripted one-time student-1 provider failure on a routine prompt and verify teacher-1 answers under a model_route (not escalation) event. Step 12 runs both audit verification and compliance emit.
3. WHEN run_demo.py --tamper is executed, THE Demo SHALL flip one byte in an audit stream, invoke the verify module, and print a failure message identifying the tampered stream and the index of the corrupted event, exiting with code 0 to indicate the tamper was successfully detected.
4. THE Demo SHALL include a CLIP-ON.md document containing at minimum: (a) instructions for pointing an agent's model base URL at a Routing_Sidecar instance, and (b) instructions for wrapping existing tools as governed MCP servers behind the MCP_Proxy.
5. WHILE the demo scenario is executing, THE Demo SHALL require no outbound network access, no API keys, and no pre-installed dependencies beyond Docker and docker compose.
