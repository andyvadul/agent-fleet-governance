# BUILD-SPEC — the Agent Fleet Governance Layer, Parts 8–12

**Audience: the implementing agent (Kiro).** This is the authoritative implementation spec for everything under `src/` and `demo/`. Read it fully before writing code.

**Precedence on conflict:** this spec → the module READMEs (`src/*/README.md`, `src/gateway/*/README.md`) → everything else. The essays in `posts/` are narrative context, not spec; **never edit anything in `posts/`, `docs/`, or `.claude/`.**

---

## 1. What is being built

A **pluggable governance layer for a fleet of AI agents** — a reference implementation, not a product. An agent (a model + tools + memory + autonomy) clips into the layer *without changing the agent's own code*: it routes through governed lanes and a routing sidecar rides beside it. The layer answers, provably: *which agents exist, what may each touch, which model answered each step, on whose behalf, at what cost, and what did the agent actually do.*

**Reference-quality over production-complete.** Every file should be readable in one sitting; every field and function will be explained line-by-line in a published essay. When a trade-off arises between clarity and completeness, choose clarity. No production hardening, no multi-tenant scale, no UI (a CLI + JSON output is the interface).

## 2. Hard rules — violating any of these is going in the wrong direction

1. **Python 3.11+, one language.** No TypeScript, no Rust, no second service language anywhere.
2. **The agent never changes.** Nothing in this repo may require an agent framework plugin, SDK import inside agent code, or agent rewrite. Governance attaches from outside: the agent gets a base URL (its sidecar) and a grant. Demo agents are plain Python scripts that call HTTP endpoints.
3. **Modules never import each other.** Every module imports only `contracts` (and third-party libs). Cross-module communication is HTTP + the three contract schemas. This is the whole thesis: the contracts are the product; modules are adapters around them.
4. **Schemas are the source of truth.** Pydantic models in `contracts/` are generated *from* the JSON Schemas by hand-written bindings and validated against them in tests. Never change a `.schema.json` to match code — change code to match the schema. Schema evolution is additive-only (new optional fields); renames/removals require a `version` bump and author sign-off.
5. **The door is off the hot path; the sidecar is in it.** The control plane (the **door**) is consulted when a grant is minted or policy changes — never per request. Do **not** build a central proxy that per-message traffic transits. The data plane (the **routing sidecar**) runs beside each agent, validates grants **locally** (Ed25519 signature + expiry + scope; no callback to the door), decides, acts, and *reports* events upstream asynchronously.
6. **LiteLLM is a library, never a server.** Use `litellm.completion()` (or acompletion) inside the sidecar as provider-translation muscle. Never deploy the LiteLLM proxy/gateway server, never depend on its DB, UI, or virtual-key system.
7. **Eval is a tripwire, not a judge.** The escalation check judges the *input* (calibrated confidence lookup + out-of-distribution distance), never the *answer*. No LLM-as-judge on the hot path, no second model call to grade responses. Nothing in the governance layer is intelligent: control plane = rules, data plane = measurements.
8. **The person is never replaced by an agent identity.** `person.id` from the grant rides through every lane, every A2A hop (via `delegation_chain`), every audit event. If a code path would log or forward an agent's identity *in place of* the person's, it is wrong. Delegation without impersonation. A standing grant (an agent on its own authority) names the agent's accountable owner as the person and binds data to the agent's own entitlements (§11.20).
9. **Providers are adapters.** Everything model-touching goes through the `ModelProvider` interface. The demo must run fully offline via `MockProvider` — `docker compose up` requires **zero API keys**. Real providers (via LiteLLM) are config, not code changes.
10. **Out of scope — do not build:** multi-agent transaction coordination / rollback across agent chains (named out of scope in the series); Kubernetes manifests or service-mesh config (the network fence is *documented*, not implemented); real vendor-registry connectors beyond the mock (the sync *pattern* is the deliverable); a real execution sandbox (interface + docs only); any UI.
11. **Naming:** the lane's Python package is `gateway.ai_llm` (underscore); its wire/lane string in audit events is `"ai-llm"` (hyphen, matches the series). Do not "fix" either to match the other.

## 3. Architecture you are implementing (fixed, not yours to redesign)

```
                    ┌──────────────────────── control plane ───────────────────────┐
                    │  DOOR (FastAPI): authn → reads REGISTRY → mints signed GRANT │
                    │  + revocation list · policy from registry records, not files │
                    └────────────▲──────────────────────────────┬──────────────────┘
            register/lifecycle   │ mint grant (off hot path)    │ revocations (poll)
                    ┌────────────┴───┐                          │
   REGISTRY (SQLite)│                │                          │
                    │       ┌────────┴─────────── data plane ───▼───────────────────┐
   AUDIT STREAM     │       │ per-agent ROUTING SIDECAR (in the agent's deployment) │
   (hash-chained    │◄──────│ validates grant locally · routes student/teacher      │
    JSONL, one      │ events│ failover · meters tokens · eval tripwire hook         │
    stream per      │       │ data-scoping + guardrail middleware                   │
    component)      │       └────────────────────────────────────────────────────────┘
                    │       MCP PROXY (lane 1) · A2A BROKER (lane 2) — also PEPs:
                    │       validate grants locally, inject credentials, audit
                    └── OBSERVABILITY reads the streams: off-path, fleet view, verify
```

- **PDP/PEP mapping** (industry terms, used in code comments and docs): the door is the Policy Decision Point; the sidecar, MCP proxy, and A2A broker are Policy Enforcement Points.
- **Kill switch** = the door adds the grant (or all of an agent's grants, or every grant) to a revocation list; PEPs poll it (2s interval, ETag) and halt on match. Grants are short-lived (default 15 min) so revocation lag is bounded either way. This polling is the *one* permitted PEP→door runtime call, and it is asynchronous to request handling.
- **Production mapping, documented not embedded:** each gateway lane README gets a short "in production" note mapping the lane to **agentgateway** (lanes as data plane) and noting the seam the reference shows that shipped products don't: the person carried across A2A, and safety-triggered (not availability-triggered) escalation.

## 4. Repository layout (create exactly this)

```
pyproject.toml              # single package "aifg", src-layout; deps pinned; extras: [demo], [ood-st]
src/
  contracts/                # EXISTS: 3 schemas + README — add:
    __init__.py
    models.py               # Pydantic v2 bindings: Grant, AuditEvent, RegistryRecord
    chain.py                # canonical_json(), event hashing, chain append + verify
    signing.py              # Ed25519 mint/verify for grants (uses `cryptography`)
  registry/
    __init__.py  store.py   # SQLite behind a Store protocol (swappable)
    service.py              # register/get/lineage/discover/deactivate + lifecycle transitions
    api.py                  # FastAPI app
    cli.py                  # `aifg registry ...` commands, JSON out
    sync.py                 # reconcile loop + MockVendorRegistry (field-mapped second store)
  gateway/
    door.py                 # control plane: mint_grant, deny, revoke, revocations endpoint
    mcp/  proxy.py          # lane 1: validate grant → inject credential → forward (MCP, or plain REST to a tool's endpoints.api) → audit
    a2a/  broker.py         # lane 2: discover (registry-backed), invoke with delegation_chain append
    ai_llm/
      sidecar.py            # FastAPI app the agent calls as its "model endpoint"
      providers.py          # ModelProvider protocol; MockProvider (keeps its own usage report for reconciliation); LiteLLMProvider
      metering.py           # token counts + cost (registry pricing) → audit events (agent_id AND person_id); per-grant budget check
      scoping.py            # data-scoping middleware (person's entitlements bound responses)
      guardrails.py         # Guardrail protocol; regex reference impls (in/out filtering)
  eval/
    assess.py               # assess(input, model_ctx) -> Assessment(confidence, ood_distance)
    calibration.py          # bucket table load/apply; JSON file, ref'd by registry lineage
    ood.py                  # OODScorer protocol; HashingVectorizerScorer default; ST optional extra
    policy.py               # should_escalate(assessment, grant.escalation) -> Decision
  observability/
    audit_store.py          # append/read hash-chained JSONL streams (one file per component)
    offpath.py              # detect: acts with no grant_id, acts outside grant scope, unregistered targets
    fleet.py                # fleet_view(window): per-agent spend, value, escalations, alerts
    cost.py                 # cost close-out: report (agent/person/cost_center/model/grant, A2A roll-up, routing savings, overhead p50/p95), reconcile vs provider usage, CSV/JSON export
    verify.py               # `aifg audit verify` — recompute chains, fail on tamper
    compliance.py           # emit evidence bundle (JSON+MD) grouped by framework tag
demo/
  compose.yaml              # registry-api, door, records-tool, hr-tool, sidecar-a, sidecar-b, sidecar-c, agent-a, agent-b, agent-c
  seeds.py                  # registers: 3 agents, 2 tools (records-tool, hr-tool), 2 models (teacher+student w/ lineage+calibration_ref+pricing)
  records_tool/             # MCP server over SQLite: per-person entitlements (alice: r1; bob: r1,r2) plus agent-c's own entitlement entry; also serves the same data as a plain REST route (endpoints.api); same code also runs the hr-tool instance (different config + credential)
  agents/agent_a.py         # plain script: asks its sidecar; delegates one task to B via broker
  agents/agent_b.py         # plain script: specialist; uses records tool
  agents/agent_c.py         # plain script: scheduled follow-up agent on standing authority; reads via MCP and via REST, then summarizes a small batch
  calibration/student.json  # canned calibration table + OOD reference inputs
  run_demo.py               # the full acceptance script (§6) with numbered, printed steps
tests/                      # pytest; see §7
```

## 5. Milestones — build in this order (dependency order, one per essay part)

**M1 — Contracts + Registry (Part 8).**
`contracts/` bindings, chain, signing; `registry/` store/service/api/cli; `sync.py` with MockVendorRegistry. **Plus the demo cast, built first** (it depends only on contracts): `demo/records_tool/` (+ the hr-tool instance), `demo/seeds.py`, `demo/calibration/student.json`, both agent scripts (with a trivial demo-local canned-response model endpoint they use until M3), and the first slice of `demo/run_demo.py`. Week-8 demo beat: the **ungoverned baseline** — the cast runs with direct tool calls that records-tool logs as no-grant access; the fleet is fully visible in the registry and completely ungoverned. Every later milestone clips governance onto this same cast and extends run_demo.
Behaviors: lifecycle enforcement (grants only to `registered|promoted` records — the door will rely on this); `lineage(model_id)` walks teacher→student and returns evals + calibration_ref; `discover(query, scope)` respects scoped discoverability; sync demo = change a record on either side, reconcile makes them converge (last-writer-wins on `updated_at`, conflicts logged as audit events `registration_change`).
*Done when:* `aifg registry register/get/lineage/discover` work against seeds; sync round-trip test passes; every mutation emits a chained audit event; the demo cast (including agent-c and the records-tool REST route) is registered and the ungoverned baseline runs (run_demo step 1 green).

**M2 — Door + Lanes 1 & 2 (Part 9).**
`door.py` mints Ed25519-signed grants composed **from registry records** (scopes ⊆ what the records allow, tier ceiling from risk_tier, budget from policy defaults); revocation endpoint. `mcp/proxy.py`: validate grant locally → confirm tool in `scopes.tools` → inject credential from a local vault file (demo: JSON) → forward → audit with `person_id`. `a2a/broker.py`: registry-backed `discover`; `invoke` appends to `delegation_chain` and hands B *the same person* — B's subsequent tool calls carry `person_id=alice` while `agent_id=agent-b`. Approval gate: grant's `escalation.requires_human` classes cause the proxy to hold the call and emit `human_approval` pending; `aifg approve <event_id>` (CLI stands in for a person) releases it. **Standing grants** (§11.20): the door also mints for an agent with no person behind the work — `authority_basis: "standing"`, `person` = the agent's registry owner, `person.entitlements_ref` = the agent's own entitlement entry, scopes from its `authority`; no person token is needed, but the record must be grantable. **Plain REST on the tool lane:** `proxy.py` forwards to a tool's `endpoints.api` exactly as it forwards MCP (same grant check, same credential injection, same audit) and records `detail.protocol: "rest"`; the lane string stays `"mcp"`.
*Done when:* the delegation test (§7.4) passes; a tampered or expired grant is rejected by the PEP with no door involvement; approval-gated call blocks until approved; the standing-grant and REST tests (§7.8, §7.9) pass; the demo cast's tool calls route through the proxy and run_demo gains the Granted, Denied, Standing, Delegated, and Held steps.

**M3 — Lane 3: the routing sidecar (Part 10).**
`sidecar.py` exposes an OpenAI-compatible `/v1/chat/completions` (that's all an agent needs to point at). Per request: validate grant → guardrail-in → choose model within `scopes.model_tiers` (routing table from registry records; student default) → **eval hook** (M4 stub returns "in distribution" until then) → call provider → failover to next tier on provider error → guardrail-out → scoping middleware (strip records the person can't see; demo: filter by entitlement tags in tool-sourced content) → meter (`tokens`, `model_id`, `person_id`) → respond. Streams events async (queue + background writer) — never block the response on audit I/O. **Cost and budget:** metering prices each call from the answering model's registry `pricing` into `cost_usd`, and records `detail.overhead_ms` (time spent in the sidecar) and `detail.provider_ms`. The sidecar keeps a per-grant spend counter and enforces the budget **before** every provider attempt, including failover and escalation attempts: it reserves the worst case — the known input tokens plus the output limit it sets on the request (`max_tokens`), priced at the attempt's model — and halts the step (`decision.outcome: "halted"`, `reason: "budget_exceeded"`) if spent + reserved would cross `budget.max_cost_usd` or `budget.max_tokens`; after the call it settles the reservation to actual usage. Reservation is atomic within the sidecar, so concurrent requests cannot jointly overshoot. **Every billed provider invocation is metered as its own event**: a student answer discarded by the tripwire is a `model_route` event with `decision.outcome: "escalated"` and its own tokens and cost, followed by the teacher's `escalation` event; a failed call is `model_route` with `outcome: "failed"` (MockProvider bills failed calls at zero). `fleet_view` surfaces budget halts as alerts. `aifg grant extend <agent> --usd N --approver <name>` is the audited override: the door re-mints the grant with the higher budget (a grant-shaping event, like delegation) and records `grant_minted` with `detail.override = {approver, previous_budget, new_budget}`.
*Done when:* agent A, unchanged except for base URL, gets answers; spend shows per agent *and* per person in `fleet_view`; provider failover test passes; the budget test (§7.10) passes; MockProvider makes all of this run keyless; the demo agents flip MODEL_BASE_URL from the demo stub to their sidecars and run_demo gains Routine, Failover, Capped, and Scoped.

**M4 — Eval + Observability (Part 11).**
`eval/`: `assess` = calibrated confidence (bucket lookup from `calibration/student.json`) + OOD distance (HashingVectorizer cosine vs reference inputs; `SentenceTransformerScorer` behind extra `[ood-st]`); `policy.should_escalate` applies grant's `escalation` block. Wire into the sidecar: escalation → teacher call → audit `escalation` event with `decision.confidence`, `decision.ood_distance`, both model ids (student overruled, teacher answered).
`observability/`: `offpath.detect` flags (a) events with missing/unknown `grant_id`, (b) acts outside grant scope, (c) targets not in the registry — demo agent A makes one raw HTTP call to an unregistered port, logged by its sidecar's egress log, to trigger this; `fleet.py` aggregates; `verify.py` recomputes chains; kill switch end-to-end (revoke → sidecar halts within poll interval → `kill` event). **Cost close-out** (`observability/cost.py`, `aifg cost report|reconcile|export`): totals by agent, person, `cost_center`, model and grant; A2A spend rolled up to the originating agent's run by joining events on `grant_id` to that grant's `grant_minted` event (a delegated grant keeps its id, §11.20); routing savings = actual cost vs the same tokens priced at the teacher; sidecar overhead p50/p95 from `detail.overhead_ms`. `reconcile` compares sidecar-metered totals with MockProvider's own usage report and prints any difference; `export` writes CSV or JSON. Response caching and data-class (e.g. PHI) routing stay out of reference scope — documented in the ai_llm README, not built.
*Done when:* the OOD input escalates and the routine input doesn't (both asserted in tests with the canned table); tamper test fails verification loudly; kill test passes; the cost tests (§7.11) pass; run_demo gains Edge, Caught, Killed, Costed, and the audit-verify half of Proven.

**M5 — Assembly (Part 12).**
`demo/compose.yaml` + health checks; `run_demo.py` finalized — the cast and earlier steps exist since M1, this milestone adds final numbering, `--tamper`, and the fresh-clone acceptance; `compliance.py` emits an evidence bundle (grants minted, escalations, approvals, lineage of every model that acted, chain-verification result) tagged to framework names (NIST AI RMF / EU AI Act / ISO 42001 — tags only, no legal mapping); top-level `CLIP-ON.md`: how to attach the layer to an existing agent (point model base URL at a sidecar; wrap tools as governed MCP; nothing else changes).
*Done when:* fresh clone → `docker compose up` → `python demo/run_demo.py` prints all §6 steps green, no keys set.

## 6. The demo scenario (this is the acceptance test — and the essays' running example)

Actors: person **alice** (entitled to record r1 only, cost center `CC-1001`) and **bob** (r1+r2); **agent-a** (assistant, risk_tier medium), **agent-b** (specialist, risk_tier high); **agent-c** (scheduled follow-up agent, risk_tier medium, owner **dana**, who is entitled to r1+r2; agent-c's own entitlement entry is r1 only; `authority.tools`: records-tool; `authority.model_tiers`: student, teacher; its grants bill research fund `RF-2001`); **records-tool** (MCP server over a seeded SQLite, also serving the same data on a plain REST route registered as `endpoints.api`); **hr-tool** (a second MCP server instance — same server code, different config: NOT in agent-a's `authority.tools`, team-scoped `visibility`, its own vault credential — it exists to demo the governed deny and discovery scoping); models **teacher-1** (mock frontier) and **student-1** (mock distilled, lineage → teacher-1, calibration_ref set), each with mock `pricing` (teacher about 20× student). MockProvider behavior: student answers routine prompts confidently; on prompts far from the calibration reference set it still answers fluently (that's the point) — only the tripwire catches it. MockProvider also supports a scripted one-time 5xx for student-1, to drive the failover step, and keeps its own usage report (what it would bill) for reconciliation.

`run_demo.py` is built incrementally: M1 ships step 1 plus the ungoverned baseline; each milestone appends its steps (M2: 2, 3, 4, 10, 11 · M3: 5, 6, 8, 9 · M4: 7, 12, 13, 14 + audit-verify · M5: compliance, final numbering, `--tamper`). The same cast performs every week — the demo is the map lighting up, in code.

1. **Seen:** seeds register everything (including hr-tool with its narrow visibility); `aifg registry lineage student-1` shows teacher, run, evals, calibration_ref.
2. **Granted:** an unregistered agent asks the door for a grant first → `grant_denied` (no record, no grant). Then the door mints alice's grant to agent-a — the request asks for records-tool AND hr-tool; the door strips hr-tool (authority intersection, visible in the `grant_minted` event). Final scopes: tools: records-tool; agents: agent-b; tiers: student, escalation→teacher; requires_human: `record_write`; cost_center: `CC-1001`.
3. **Denied:** agent-a calls hr-tool anyway → MCP proxy denies (`tool_call` denied, "outside grant scope") — the governed deny, on camera.
4. **Standing:** agent-c starts on its schedule with no person behind it → the door mints a **standing** grant (`authority_basis: "standing"`, `person` = its owner dana, `entitlements_ref` = agent-c's own entry, cost_center `RF-2001`). It reads r1 through records-tool over MCP, then the same record through the proxy's REST route: both calls carry agent-c's identity and grant, with `detail.protocol` `mcp` and `rest`. It asks for r2 and is refused — dana could see r2, but a standing grant never borrows the owner's access.
5. **Routine:** alice asks a routine question → sidecar routes to student-1 → metered (tokens and `cost_usd`) to agent-a *and* alice.
6. **Failover:** a routine question with student-1's scripted provider failure → sidecar fails over → **teacher-1 answers, event is `model_route`** (availability, not safety).
7. **Edge:** alice asks the OOD question → tripwire fires → **teacher-1 answers again, event is `escalation`** with both signals. Same teacher, two different reasons — only the audit trail tells them apart, which is the whole point.
8. **Capped:** agent-c summarizes a five-record batch on student-1; its grant's `budget.max_cost_usd` is set so the fourth call would cross it → the sidecar halts that step before calling the provider (`halted`, `budget_exceeded`) and `fleet_view` shows the alert. `aifg grant extend agent-c --usd <n> --approver dana` re-mints the grant with the override recorded; the batch finishes.
9. **Scoped:** alice asks for r2 → scoping middleware strips it → response says not available; audit shows the redaction.
10. **Delegated:** agent-a hands a subtask to agent-b via the broker → `delegation_chain` grows one hop → b's tool call carries `person_id=alice`, and (from M3) b's model call through its sidecar is metered under the same grant, within the allowance the delegation named; r2 stays invisible *even through b* (bob's wider entitlement is irrelevant — the person in the grant is alice).
11. **Held:** a `record_write` attempt parks on human approval → `aifg approve` releases it.
12. **Caught:** agent-a's scripted off-path call raises an `off_path_detected` alert in `fleet_view`.
13. **Killed:** `aifg kill agent-a` → next sidecar call halts with a `kill` event.
14. **Costed:** `aifg cost report` shows totals by agent, person, cost center, model and grant — agent-b's model spend from Delegated rolls up under agent-a's run; routing savings against all-teacher pricing; sidecar overhead p50/p95. `aifg cost reconcile` matches MockProvider's usage report with zero difference; `aifg cost export --format csv` writes the chargeback file.
15. **Proven:** `aifg audit verify` passes; `run_demo.py --tamper` flips one byte in a stream and verification fails; `aifg compliance emit` writes the evidence bundle.

### The scorecard these steps answer

The same criteria the series uses to judge any governance layer — a vendor's or this one. `run_demo.py` prints each step under its scorecard item.

| Scorecard item | What must be shown | Demo steps |
|---|---|---|
| 1. Agent on its own authority → a tool over MCP and as an API | no record, no grant; short-lived credentials, no keys held by the agent; the agent on every audit event on both paths; deny outside the grant; budget hard stop with audited override; revoke and halt | Seen, Granted, Standing, Denied, Capped, Killed |
| 2. Agent to agent | discovery from the registry; authorization at each hop; one grant id across the chain; cost rolled up to the originating run | Granted, Delegated, Costed |
| 3. Agent acting for a person | the person on every act, without impersonation; what the person may see bounds what the agent returns; a consequential write held for a human | Granted, Scoped, Delegated, Held |
| 4. Model cost close-out | metering and pricing per call; attribution by agent, person, cost center, model and run; reconciliation to the provider; routing savings; gateway overhead; chargeback export | Routine, Failover, Edge, Capped, Costed |
| Proof | raw records anyone can verify after the fact; ungoverned acts surfaced | Caught, Proven |

Documented, not built: response caching, data-class (e.g. PHI) model routing, reconciliation against a real provider invoice, and the network fence (§2 rule 10).

An orchestrator running under the layer is judged on two more items, outside this repo's build: **5. real-time workflow** (a person's request runs end to end in seconds — book or hand off — with the person carried and every endpoint configurable to the layer) and **6. batch workflow** (a scheduled run on standing authority over a cohort, with review, restart without duplicates, budget stop and revocation mid-run).

## 7. Testing requirements (pytest; no network; MockProvider only)

1. **Contract round-trips:** every Pydantic model validates against its JSON Schema (use `jsonschema`); unknown-field and missing-required cases fail.
2. **Chain:** append N events → verify; mutate any one → verify fails at that index. Canonical form: `json.dumps(obj, sort_keys=True, separators=(",", ":"))` over the event minus `hash`, SHA-256, hex.
3. **Grant validation at a PEP:** valid passes; expired fails; signature-tampered fails; out-of-scope tool fails; revoked fails after one poll tick — all with the door process dead (locality proof).
4. **Delegation (the differentiator):** A→B hop preserves `person.id`, appends exactly one chain entry, and B's audit events carry alice's `person_id`. This test is the repo's crown jewel; name it `test_person_survives_the_hop`.
5. **Tripwire:** canned calibration + reference inputs → routine prompt does not escalate, OOD prompt does; assert the `escalation` event's `decision` fields.
6. **Failover ≠ escalation:** provider error triggers tier failover with a `model_route` event; low confidence triggers `escalation` — assert the two paths emit different event types.
7. **Scoping:** alice never receives r2 through any path (direct, delegated).
8. **Standing grant:** the door mints a standing grant only for a grantable agent record and without a person token; `authority_basis == "standing"`, `person.id` is the record's owner, `entitlements_ref` is the agent's own entry; agent-c never receives r2 although its owner dana could (no borrowing of the owner's access).
9. **REST on the tool lane:** the REST route gets the same grant check and credential injection as MCP; an out-of-scope tool is denied on REST too; the two paths' audit events differ only in `detail.protocol`.
10. **Budget:** a call whose reserved worst case (input tokens + the enforced output limit) would cross `budget.max_cost_usd` (or `max_tokens`) halts with `reason: "budget_exceeded"` *before* the provider is called — spend never exceeds the cap, with variable-length responses, with a failover or escalation attempt inside the step, and with concurrent requests; `aifg grant extend` re-mints with `detail.override` recorded, and the next call succeeds. A delegated copy spends only its own allowance.
11. **Cost:** each event's `cost_usd` equals tokens × the model's registry `pricing`; a student answer discarded by the tripwire is metered as its own `model_route` event (`outcome: "escalated"`), so totals include it; agent-b's spend under a delegated grant rolls up to agent-a's run; `reconcile` reports zero difference against MockProvider's usage report — including after a confidence escalation — and reports a scripted billing discrepancy when one is injected.

## 8. Glossary — series word → code name (use these; invent nothing)

| Series says | Code says |
|---|---|
| the door / control plane | `gateway/door.py` (PDP) |
| routing sidecar / data plane | `gateway/ai_llm/sidecar.py` (PEP) |
| grant / scoped token | `contracts.models.Grant` |
| teacher / student | model registry records, `tier: teacher\|student` |
| tripwire | `eval.assess` + `eval.policy.should_escalate` |
| the overrule | audit event `type: escalation` |
| carry the person / OBO | `Grant.person` + `delegation_chain` |
| off-path / allow-and-observe | `observability.offpath` |
| kill switch | door revocation list + PEP poll |
| agent on its own authority / standing authority | `Grant.authority_basis = "standing"` (person = accountable owner) |
| a tool reached as a plain API | registry `endpoints.api` + tool-lane event `detail.protocol: "rest"` |
| budget hard stop / audited override | sidecar `decision.reason: "budget_exceeded"` / `aifg grant extend` → `grant_minted.detail.override` |
| who pays (cost center, research fund) | `Grant.cost_center` |
| cost close-out | `observability/cost.py`: `aifg cost report \| reconcile \| export` |
| the scorecard | §6 scorecard table; `run_demo.py` groups its steps under it |
| lane strings in events | `"mcp"`, `"a2a"`, `"ai-llm"`, `"control"`, `"runtime"` |

## 9. When something is ambiguous

Stop and ask the author (Andy). Do not fill gaps by adding scope — the failure mode this spec exists to prevent is a plausible feature that contradicts the series. If a module README and this spec disagree, this spec wins; flag the disagreement rather than silently reconciling.

## 10. Design resolutions (2026-08-08 — after review of the generated requirements; these override any conflicting requirement)

1. **Door authorization source = `authority`, never `surfaces`.** The registry record now carries an `authority` block ({tools, agents, model_tiers}) — the ceiling of what the door may grant, intersected with the request. `surfaces` records exposure for observability and is **never** an authorization input.
2. **Delegation re-mints at the door.** Appending to `delegation_chain` changes the grant and would invalidate its Ed25519 signature. Resolution: the A2A broker calls a door endpoint (`delegate`) that verifies the presented grant, appends the hop, and re-signs. A delegation is a *grant-shaping event* — control-plane work, off the per-message path — so this does not violate the hot-path rule. Only the door ever signs.
3. **Never fail closed on revocation-poll failure.** If the door is unreachable, PEPs keep serving until grant expiry — that is the design's stated bound on revocation lag, and it is what keeps the door's *availability* off the hot path (see §7.3's locality proof: PEP validation must pass with the door process dead). Do not reject requests after N failed polls.
4. **Kill blocks re-minting.** `aifg kill agent-a` = revoke the agent's active grants **and** transition its registry record out of grantable lifecycle states. Without the second half, a killed agent simply requests a fresh grant.
5. **Eval timing is two-stage.** OOD distance is computed **pre-call** (input-side). Calibrated confidence applies to the **student's reported signal after its call** (the MockProvider returns a confidence signal; the calibration table maps signal → historical accuracy). If the tripwire fires, the student's answer is **discarded before anything acts on it** and the step re-routes to the teacher. The check still never judges answer *content* — it reads the input's statistics and the student's self-reported signal, nothing else.
6. **Off-path demo trigger.** A per-agent sidecar cannot observe an agent's raw sockets — do not build an "egress log." The demo's off-path act is a **direct, ungoverned call to the records-tool** (bypassing the MCP proxy); the demo tool server logs any access arriving without a grant as an event with no `grant_id`, which the off-path detector flags as "no valid grant." (This is the shadow-access story, told honestly; the network fence that would *block* it stays documented-not-implemented.)
7. **Chain hash formula, pinned.** `hash = SHA-256(canonical_json(event minus hash))`, where `prev_hash` is already a field *inside* the event. No additional concatenation of prev_hash bytes — it is hashed once, as part of the canonical JSON.
8. **Availability failover set.** On provider error: remaining models within `scopes.model_tiers` first, then `escalation.to_tiers` as last resort. The event stays `model_route` (availability), never `escalation` (safety) — even when failover lands on the teacher.
9. **`requires_human` matches MCP method names** (action classes like `record_write`), not server ids. `scopes.tools` lists server ids; `requires_human` lists method names on those servers.
10. **Grant transport.** The agent presents its grant as the standard `Authorization: Bearer` value — the api-key slot every OpenAI-compatible client already has, so no governance-specific headers and no agent code change. Obtaining/refreshing the grant is the launcher's job (demo: injected at start; TTL covers the run). Document in `CLIP-ON.md`.
11. **`escalation.may_escalate` gates the tripwire.** If the tripwire fires and `may_escalate` is false (or `to_tiers` is empty), the sidecar **halts the step** (denied outcome, audit event with the signals) rather than serving the student's answer or silently escalating.
12. **Lifecycle transition graph, pinned:** `registered → promoted`; `promoted → deprecated → decommissioned`; `promoted → rolled_back → promoted|decommissioned`; `registered → decommissioned`. Grantable states: `registered`, `promoted`. Anything else is an invalid transition.
13. **Scoped discovery field.** Discovery scoping keys off a new optional `visibility` string on the registry record (e.g. `shared` | team id); absent = discoverable everywhere. (Additive schema change, applied.)
14. **Fleet view meters value, not only spend.** Components may carry a `detail.value` object on completion events (e.g. resolved: true); `fleet_view` aggregates it alongside spend per agent. Reference-thin, but the axis must exist.
15. **Shared PEP validation lives in `contracts`.** Signature/expiry/scope checking is one helper in `contracts` (e.g. `contracts.signing.validate`), imported by all three PEPs — module-isolation rule intact (modules import only `contracts`).
16. **Streaming: not implemented.** The sidecar accepts the `stream` field and returns a non-streamed response with `stream: false` semantics (documented); implementing SSE is out of reference scope.
17. **Eval is a library, not a service.** The tripwire is a data-plane measurement and runs in-process inside the sidecar — there is no eval HTTP service, and adding a per-request network hop for it would be wrong. Amendment to hard rule 3: `eval` is importable the way `contracts` is; the sidecar may import `eval`; `eval` itself imports only `contracts` (and third-party libs). The import-boundary check's allowlist is therefore {contracts, eval-from-gateway.ai_llm}; every other cross-module import remains forbidden. Eval keeps its own package, README, and essay (Part 11) — it is a module by authorship, a library by deployment.
18. **The person comes from an IdP, and only the door ever sees it.** The door's mint is a token exchange (the RFC 8693 pattern): a person's OIDC-shaped token — demo: signed by a demo IdP keypair, obtained via `aifg demo login <person>`; production: the enterprise OIDC provider (Ping, Okta, Entra, …) via issuer-key/JWKS config — is validated at the door, and `grant.person.id` = the token's `sub`. Missing/invalid/expired person token → `grant_denied`. PEPs never receive or validate IdP tokens; person identity reaches them only inside door-signed grants, so the IdP stays off the hot path and the locality proof stands. `entitlements_ref` may resolve to the same directory in production; the demo keeps the records-tool table. No real-IdP integration in the reference — the mock issuer is a demo fixture; the production mapping is CLIP-ON documentation.
19. **Registration at birth + environments.** The registry record has an optional `deployments` map (env → {revision, since}): lifecycle is *maturity*, deployments is *location*; per-environment enforcement posture (observe vs enforce) is door policy, not schema. How dev agents get registered is three mechanisms (see `src/registry/README.md`): credentials as the forcing function (the door only mints for registered agents, and agents never hold raw keys — implemented), shadow-agent reconciliation (sync + off-path — pattern), and the CI gate (a registry lookup in the deploy pipeline — documented, not built). No new requirements or tasks: the field is additive and inert in the reference; the gate uses the existing CLI.

## 11. Design resolutions (2026-11-25 — scorecard alignment; these override any conflicting requirement)

20. **The demo answers a scorecard.** §6 now ends with the scorecard the series and real vendor evaluations share: (1) agent on its own authority to a tool over MCP and as an API, (2) agent to agent, (3) agent acting for a person, (4) model cost close-out, plus proof. Four additions close the gaps, all additive to the contracts (no `version` bump):
    - **Standing authority without breaking rule 8.** `grant.person` stays required. A standing grant (`authority_basis: "standing"`) names the agent's **accountable owner** from its registry record as `person`, so every act still names a human, while `person.entitlements_ref` points at the **agent's own** entitlements — the agent never borrows the owner's access. The door mints it without a person token, from the agent record's `authority` alone. Data scoping (the records-tool and the sidecar's scoping middleware) resolves entitlements by `entitlements_ref` when present, and by `person.id` only when it is absent.
    - **Plain APIs ride the tool lane.** A tool may register `endpoints.api`; the MCP proxy forwards REST with the same grant check, credential injection and audit. The lane string stays `"mcp"` (the tool lane); `detail.protocol` says `mcp` or `rest`. No fourth lane.
    - **Budgets are enforced, not just reported.** The sidecar reserves each attempt's worst case before calling the provider and halts the step if the reservation would cross the grant's budget; the override is a door re-mint (a grant-shaping event, like §10.2 delegation), recorded with its approver. Budgets are enforced per copy of the grant: when the door re-signs a delegated copy it sets that copy's `budget` to the allowance named in the delegation request, capped at the parent's budget, and records the allowance in the delegation event; the parent's copy is not reduced. Spend across a chain is therefore bounded by the sum of its allowances, which `fleet_view` compares with the parent's budget. A single shared counter across sidecars would need a per-request call to the door and break rule 5 — documented, not built.
    - **Cost is a first-class reader.** Model events carry `cost_usd` from registry `pricing`; grants carry `cost_center`, which the launcher passes in the mint request (demo: `aifg demo login alice --cost-center CC-1001`; agent-c's comes from its launcher config) and the door copies into the grant and its `grant_minted` event without validating it (reference scope); `observability/cost.py` reports, reconciles and exports. A delegated grant keeps its `grant_id` when the door re-signs it (§10.2), so A2A spend rolls up to the originating run by joining on `grant_id`.
