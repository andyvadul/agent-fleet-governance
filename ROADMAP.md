# Roadmap

The build maps one-to-one onto the second half of the [*Open Ground* series](posts/README.md). Each week ships a working component and lights up the corresponding layer of the [architecture map](posts/assets/architecture.png).

| Week | Ships | Module |
|------|-------|--------|
| 8  | The Registry — agents, tools & models registered; teacher→student lineage; agent identity & authority | [`src/registry/`](src/registry/) |
| 9  | Gateway lanes 1 & 2 — `agent→tool` (MCP proxy) and `agent→agent` (A2A broker) | [`src/gateway/mcp/`](src/gateway/mcp/), [`src/gateway/a2a/`](src/gateway/a2a/) |
| 10 | Gateway lane 3 — `agent→model` (AI-LLM router: routing, failover, token metering) + identity propagation across all lanes | [`src/gateway/ai-llm/`](src/gateway/ai-llm/) |
| 11 | Runtime eval, escalation & observability — OOD/confidence → teacher fallback; action audit; off-path detection | [`src/eval/`](src/eval/), [`src/observability/`](src/observability/) |
| 12 | Ship — assemble the pluggable layer, clip-on guide, invite forks | (integration + top-level packaging) |

## Open decisions

- **Implementation stack — decide before Week 7.** Python (broadest reach in the agent/MCP ecosystem; safest default) vs. TypeScript (sits closer to the app/gateway tier). The `src/` layout is language-agnostic until this lands.
- **Deployment shape.** Sidecar/proxy is the working assumption; confirm against a real agent framework during Week 9.
- **Persistence.** Registry + lineage store — start with a file/SQLite reference, leave the interface swappable.

## Non-goals (for the reference)

Production hardening, multi-tenant scale, and a UI are explicitly out of scope. This is a clarity-first reference others fork — not a platform.
