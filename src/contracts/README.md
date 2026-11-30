# contracts/ — the three schemas that make five modules one layer

The series' thesis is that fleet governance is an **integration problem, not a build problem**. In code, that means the product is not the modules — it is the contracts they share. Every module is an adapter around these three schemas; no module imports another module, only the contracts.

| Contract | Minted / written by | Validated / read by | Ships with |
|---|---|---|---|
| [`grant.schema.json`](grant.schema.json) | the gateway's **door** (control plane) | every PEP: MCP proxy, A2A broker, routing sidecar | Part 9 |
| [`audit-event.schema.json`](audit-event.schema.json) | every component, on every governed act | costing (Part 10), observability (Part 11), compliance emitter (Part 12) | Part 9 |
| [`registry-record.schema.json`](registry-record.schema.json) | the **registry** | the door (policy source), the sync adapters, the map | Part 8 |

## The grant

The identity thread made concrete: *person + agent + scopes + model tiers + budget + expiry*, minted once at the door (off the hot path), validated **locally** by each enforcement point — no callback to the door per request. The `delegation_chain` is the differentiator no product ships: when agent A hands work to agent B, the person rides in the grant, so B acts *for the same human* — delegation without impersonation.

Two optional fields cover the rest of the scorecard. `authority_basis` says whether the agent acts **on behalf of** the person or on its own **standing** authority (a scheduled agent with no one behind the work); a standing grant still names a human — the agent's accountable owner — but scopes data to the agent's own entitlements, never the owner's. `cost_center` says who pays, so spend lands on the right budget.

## The audit event

One schema for every governed act: tool call, A2A hop, model route, escalation, approval, kill, registration change. Each event carries `prev_hash`/`hash` (a hash chain per stream), so Part 12's tamper-evident audit is a property of the stream, not a bolt-on. Costing is a *reader* of this stream (sum tokens and `cost_usd` by agent, person, cost center and grant); so is off-path detection (diff acts against the grant); so is the compliance-artifact emitter (format events against a framework's evidence list).

## The registry record

OASF-aligned, one record shape for all three kinds — agent, tool, model — carrying what everything else reads: **lineage** (teacher → student, training run, evals), **risk tier**, a **named accountable owner**, **lifecycle state**, and the data/memory surfaces the actor touches. Tools may expose a plain REST endpoint (`endpoints.api`) beside MCP; models carry list `pricing` so metered tokens become cost. Register once; policy reads it everywhere. The door composes grants from these records; it holds no policy store of its own.

## Conventions

- Schemas are JSON Schema (draft 2020-12). Python models are generated/validated from these files, not the other way round — the schema is the contract, the code is a binding.
- Additive evolution only: new optional fields are fine; renames and removals are breaking and need a `version` bump.
- Reference-quality over production-complete: every field here earns a sentence in a Part 8–12 post. If it can't be explained, it doesn't ship.
