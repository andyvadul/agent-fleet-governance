# src — the Agent Fleet Governance Layer

A pluggable layer that sits **between agents and what they consume** — without changing the agent. Built on open standards (MCP, A2A) so it's framework- and provider-agnostic, and deployed as a sidecar/proxy the agent routes through.

> **Stack is not yet chosen** (Python vs TypeScript — see [ROADMAP](../ROADMAP.md)). These folders define the module boundaries and contracts; language-specific scaffolding lands before Week 7.

## The unit of governance is the agent

An agent = a model + tools + memory + autonomy to act. It *acts* (touches systems of record), *composes* (calls other agents), and carries *standing authority*. So this layer governs agents — not just the models under them.

## Modules

| Module | Governs | Ships |
|--------|---------|-------|
| [`registry/`](registry/) | What exists — agents, tools, models — and their lineage & authority | Week 8 |
| [`gateway/mcp/`](gateway/mcp/) | `agent → tool` — policy, credential injection, audit | Week 9 |
| [`gateway/a2a/`](gateway/a2a/) | `agent → agent` — discovery, authorization | Week 9 |
| [`gateway/ai-llm/`](gateway/ai-llm/) | `agent → model` — routing, failover, token metering + cost | Week 10 |
| [`eval/`](eval/) | Confidence/OOD checks, escalation-to-teacher, in-production evaluation | Week 11 |
| [`observability/`](observability/) | Runtime action audit + off-path behavior detection | Week 11 |

## Cross-cutting

**End-user identity** is carried through every gateway lane (right-to-know / PHI). **Lineage & provenance**, **audit of actions (not just answers)**, and **runtime observability** cut across all modules. Alignment targets: NIST AI RMF, AI TRiSM.

## Design principles

1. **The agent doesn't change** — it routes through the layer; the layer is not a rewrite of the agent framework.
2. **Register everything; scope discovery** — visibility is the baseline for governance and audit; discoverability is a policy.
3. **Open standards over lock-in** — MCP and A2A as the portable substrate; providers are adapters.
4. **Gateway steps out of the hot path** — short-lived tokens, then direct conversation; the gateway is an enforcement + metering point, not a per-message bottleneck.
5. **Clarity over completeness** — this is a reference to learn from and fork.
