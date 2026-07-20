# Roadmap

The build maps one-to-one onto the second half of the [*Open Ground* series](posts/README.md). Each week ships a working component and lights up the corresponding layer of the [architecture map](posts/assets/architecture.png).

**Publishing cadence:** Wednesdays at 3:00 PM ET, one post per week (author holds 3–5 PM ET to reply live). Week 1 was an exception (posted Sun 2026-07-19); the standing slot starts with Week 2. Full per-week checklist in [`posts/README.md`](posts/README.md).

| Week | Ships | Module |
|------|-------|--------|
| 8  | The Registry — agents, tools & models registered; teacher→student lineage; agent identity & authority | [`src/registry/`](src/registry/) |
| 9  | Gateway lanes 1 & 2 — `agent→tool` (MCP proxy) and `agent→agent` (A2A broker) | [`src/gateway/mcp/`](src/gateway/mcp/), [`src/gateway/a2a/`](src/gateway/a2a/) |
| 10 | Gateway lane 3 — `agent→model` (AI-LLM router: routing, failover, token metering) + identity propagation across all lanes | [`src/gateway/ai-llm/`](src/gateway/ai-llm/) |
| 11 | Runtime eval, escalation & observability — OOD/confidence → teacher fallback; action audit; off-path detection | [`src/eval/`](src/eval/), [`src/observability/`](src/observability/) |
| 12 | Ship — assemble the pluggable layer, clip-on guide, invite forks | (integration + top-level packaging) |

## Positioning (the series' spine — set in Week 1)

Governing a fleet of agents is an **integration problem, not a build problem.** The pieces already ship per-vendor, in silos — model/LLM gateways, token metering, runtime monitoring, drift detection, A2A brokers. What nobody sells is the seam that joins them into one governed, portable, end-to-end view. So the reference is **not "another governance tool"** — it's the vendor-neutral **assembly layer** that ties the silos together across clouds.

This sharpened after Databricks shipped **Unity AI Gateway** (~2026-07-05; joined by Anthropic's InfoSec gateway, Kong, the hyperscalers). Each governs its own walled universe; the **open, cross-cloud, forkable** layer is what's still open ground — plus the parts genuinely unsolved (governing non-MCP / dynamic agent behaviour; cross-cloud portability — see O9 in [`posts/references/ADR-agentic-registry-gateway-poc.md`](posts/references/ADR-agentic-registry-gateway-poc.md)).

**Audience frame:** Week 1's CTA sorts readers into **"walled garden" vs. "stitching across clouds."** Carry that tension through Weeks 2–12; frame the Week 7 reveal and the build weeks as **adapters / assembly over open standards (MCP, A2A)**, not from-scratch builds.

**The diagram is that seam, made visible.** Week 1 shows the problem only (the hero: a scattered, ungoverned fleet). The master map then assembles one layer per week (Weeks 2–6), reveals in full at Week 7, and is annotated with code in Weeks 8–12 — so it is the visual payoff of the walled-vs-stitching tension. Do **not** show the map in Week 1; the article only teases it.

## Open decisions

- **Implementation stack — decide before Week 7.** Python (broadest reach in the agent/MCP ecosystem; safest default) vs. TypeScript (sits closer to the app/gateway tier). The `src/` layout is language-agnostic until this lands.
- **Deployment shape.** Sidecar/proxy is the working assumption; confirm against a real agent framework during Week 9.
- **Persistence.** Registry + lineage store — start with a file/SQLite reference, leave the interface swappable.

## Non-goals (for the reference)

Production hardening, multi-tenant scale, and a UI are explicitly out of scope. This is a clarity-first reference others fork — not a platform.
