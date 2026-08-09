# src — the Agent Fleet Governance Layer

A pluggable layer that sits **between agents and what they consume** — without changing the agent. Built on open standards (MCP, A2A) so it's framework- and provider-agnostic, and deployed as a sidecar/proxy the agent routes through.

> **Stack: Python** (decided 2026-08-08 — see Decisions in [ROADMAP](../ROADMAP.md)). **The implementation spec is [`BUILD-SPEC.md`](BUILD-SPEC.md)** — authoritative for everything under `src/` and `demo/`; the module READMEs are the per-module specs it consolidates. Shared contracts live in [`contracts/`](contracts/).

## The unit of governance is the agent

An agent = a model + tools + memory + autonomy to act. It *acts* (touches systems of record), *composes* (calls other agents), and carries *standing authority*. So this layer governs agents — not just the models under them.

## Modules

| Module | Governs | Ships |
|--------|---------|-------|
| [`registry/`](registry/) | What exists — agents, tools, models — and their lineage & authority | Part 8 |
| [`gateway/mcp/`](gateway/mcp/) | `agent → tool` — policy, credential injection, audit | Part 9 |
| [`gateway/a2a/`](gateway/a2a/) | `agent → agent` — discovery, authorization | Part 9 |
| [`gateway/ai_llm/`](gateway/ai_llm/) | `agent → model` — routing, failover, token metering + cost | Part 10 |
| [`eval/`](eval/) | Confidence/OOD checks, escalation-to-teacher, in-production evaluation | Part 11 |
| [`observability/`](observability/) | Runtime action audit + off-path behavior detection | Part 11 |

## Cross-cutting

**End-user identity** is carried through every gateway lane (right-to-know / PHI). **Lineage & provenance**, **audit of actions (not just answers)**, and **runtime observability** cut across all modules. Alignment targets: NIST AI RMF, AI TRiSM.

## Design principles

1. **The agent doesn't change** — it routes through the layer; the layer is not a rewrite of the agent framework.
2. **Register everything; scope discovery** — visibility is the baseline for governance and audit; discoverability is a policy.
3. **Open standards over lock-in** — MCP and A2A as the portable substrate; providers are adapters.
4. **Gateway steps out of the hot path** — short-lived tokens, then direct conversation; the gateway is an enforcement + metering point, not a per-message bottleneck.
5. **Clarity over completeness** — this is a reference to learn from and fork.
