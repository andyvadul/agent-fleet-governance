# gateway/ai_llm/ — agent → model lane

*Ships: Part 10*

Mediates an agent calling a **model**. This is where the model portfolio meets governance: which agent used which model, how much, on whose behalf.

## Responsibilities

- **Routing**: send each call to the right model in the portfolio (frontier teacher / hosted open / distilled student), with **failover**.
- **Token metering + cost attribution**: per-agent, per-model usage and spend — the metric the whole cost argument turns on. Each call is priced from the model's registry `pricing` and attributed to the agent, the person, the grant's `cost_center`, and the run.
- **Budget enforcement**: the sidecar halts a step *before* a call that would cross the grant's budget; raising it is an audited re-mint at the door, never a local bypass.
- **Identity**: carry the initiating user through to the inference call and its logs.
- **Safety-aware routing hook**: routing decisions are not purely cost decisions. Before dropping to a cheaper/distilled model, consult [`eval/`](../../eval/) — the router must be able to escalate to the teacher at the edge of the student's competence, and log it.

## Why this lane is special

Routing a model *inside an autonomous agent* is a safety decision, not just a cost one — safe-on-the-teacher is not safe-on-the-student. This lane is where that decision is made, metered, and recorded.

## Deployment: two planes

The lane is a two-plane system (Part 4 seeds the vocabulary; Part 10 is the full treatment):

- **Control plane** — the gateway's door: holds the routing policy (allowed model tiers, who may escalate, on whose behalf, within what budget), authn/authz, and mints the scoped token. Off the hot path.
- **Data plane** — the **routing sidecar**: rides in the agent's deployment, makes the per-request choice (model, failover, escalation to the teacher) in the hot path, validates the token locally, and streams decisions + token counts back up. Build once, clip onto any agent regardless of framework. The gateway owns and versions the sidecar, so the escalation log is written by code the agent can't edit — audit integrity comes from ownership, not trust.

## Documented, not built

- **Response caching** (exact or semantic): it cuts cost, but a cache holding responses with regulated data needs per-data-class controls. A production lane should make caching a per-route policy, off by default for regulated data.
- **Data-class routing** (e.g. PHI only to endpoints covered by the right agreement): a production lane tags calls by data class and restricts them to cleared model endpoints. The reference's tier routing shows the mechanism; it does not tag data classes.
- **Reconciling against a real provider invoice**: the reference reconciles against MockProvider's own usage report; with real providers the same report comes from the provider's usage API.

## Interface (draft)

`route(request, agent_ctx, user_ctx) -> (model, response)` · `meter(agent_id, model_id, tokens, cost)` · escalation callback into `eval/`.
