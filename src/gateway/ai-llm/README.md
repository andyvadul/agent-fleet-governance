# gateway/ai-llm/ — agent → model lane

*Ships: Week 10*

Mediates an agent calling a **model**. This is where the model portfolio meets governance: which agent used which model, how much, on whose behalf.

## Responsibilities

- **Routing**: send each call to the right model in the portfolio (frontier teacher / hosted open / distilled student), with **failover**.
- **Token metering + cost attribution**: per-agent, per-model usage and spend — the metric the whole cost argument turns on.
- **Identity**: carry the initiating user through to the inference call and its logs.
- **Safety-aware routing hook**: routing decisions are not purely cost decisions. Before dropping to a cheaper/distilled model, consult [`eval/`](../../eval/) — the router must be able to escalate to the teacher at the edge of the student's competence, and log it.

## Why this lane is special

Routing a model *inside an autonomous agent* is a safety decision, not just a cost one — safe-on-the-teacher is not safe-on-the-student. This lane is where that decision is made, metered, and recorded.

## Interface (draft)

`route(request, agent_ctx, user_ctx) -> (model, response)` · `meter(agent_id, model_id, tokens, cost)` · escalation callback into `eval/`.
