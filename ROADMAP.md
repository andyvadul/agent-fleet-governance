# Roadmap

The build maps one-to-one onto the second half of the [*Open Ground* series](posts/README.md). Each part ships a working component and lights up the corresponding layer of the [architecture map](posts/assets/architecture.png).

**Publishing cadence:** Wednesdays at 3:00 PM ET, one post per week (author holds 3–5 PM ET to reply live). Part 1 was an exception (posted Sun 2026-07-19); the standing slot starts with Part 2. Full per-week checklist in [`posts/README.md`](posts/README.md).

| Part | Ships | Module |
|------|-------|--------|
| 8  | The Registry — agents, tools & models registered; teacher→student lineage; agent identity & authority | [`src/registry/`](src/registry/) |
| 9  | Gateway lanes 1 & 2 — `agent→tool` (MCP proxy) and `agent→agent` (A2A broker) | [`src/gateway/mcp/`](src/gateway/mcp/), [`src/gateway/a2a/`](src/gateway/a2a/) |
| 10 | Gateway lane 3 — `agent→model` (AI-LLM router: routing, failover, token metering) + identity propagation across all lanes | [`src/gateway/ai_llm/`](src/gateway/ai_llm/) |
| 11 | Runtime eval, escalation & observability — OOD/confidence → teacher fallback; action audit; off-path detection | [`src/eval/`](src/eval/), [`src/observability/`](src/observability/) |
| 12 | Ship — assemble the pluggable layer, clip-on guide, invite forks | (integration + top-level packaging) |

## Positioning (the series' spine — set in Part 1)

Governing a fleet of agents is an **integration problem, not a build problem.** The pieces already ship per-vendor, in silos — model/LLM gateways, token metering, runtime monitoring, drift detection, A2A brokers. What nobody sells is the seam that joins them into one governed, portable, end-to-end view. So the reference is **not "another governance tool"** — it's the vendor-neutral **assembly layer** that ties the silos together across clouds.

This sharpened after Databricks shipped **Unity AI Gateway** (~2026-07-05; joined by Anthropic's InfoSec gateway, Kong, the hyperscalers). Each governs its own walled universe; the **open, cross-cloud, forkable** layer is what's still open ground — plus the parts genuinely unsolved (governing non-MCP / dynamic agent behaviour; cross-cloud portability — see O9 in [`posts/references/ADR-agentic-registry-gateway-poc.md`](posts/references/ADR-agentic-registry-gateway-poc.md)).

**Audience frame:** Part 1's CTA sorts readers into **"walled garden" vs. "stitching across clouds."** Carry that tension through Parts 2–12; frame the Part 7 reveal and the build weeks as **adapters / assembly over open standards (MCP, A2A)**, not from-scratch builds.

**The diagram is that seam, made visible.** Part 1 shows the problem only (the hero: a scattered, ungoverned fleet). The master map then assembles one layer per week (Parts 2–6), reveals in full at Part 7, and is annotated with code in Parts 8–12 — so it is the visual payoff of the walled-vs-stitching tension. Do **not** show the map in Part 1; the article only teases it.

## Decisions

- **Implementation stack: Python** (decided 2026-08-08). Broadest reach in the agent/MCP ecosystem — official MCP + A2A SDKs, LiteLLM as a *library* inside the lane-3 sidecar (its proxy half deliberately unused), FastAPI for the door.
- **Gateway lanes 1–2: thin reference lanes** (decided 2026-08-08). Small, fully readable proxies/brokers in Python; each lane's README maps to agentgateway for production — the reference shows the seams it doesn't ship (the person across A2A). agentgateway is the documented mapping, not an embedded base.
- **Contracts before modules.** Three shared schemas are the assembly layer: the **grant** (person + agent + scope + tiers + budget, minted at the door, validated locally by every PEP), the **audit event** (one hash-chained stream every component writes; costing, observability, and the Part 12 compliance emitter are readers), and the **registry record** (OASF-aligned, carrying lineage, risk tier, owner, lifecycle). See [`src/contracts/`](src/contracts/).
- **Implementation spec: [`src/BUILD-SPEC.md`](src/BUILD-SPEC.md)** (2026-08-08) — the authoritative build document (hard rules, milestones M1–M5 mapped to Parts 8–12, demo scenario as acceptance, testing requirements, glossary). Written to be handed to a coding agent.

## Open decisions

- **Deployment shape.** Sidecar/proxy is the working assumption (Parts 4/10 frame it as the gateway's data plane); confirm against a real agent framework during Part 9.
- **Persistence.** Registry + lineage store — start with a file/SQLite reference, leave the interface swappable.

## Non-goals (for the reference)

Production hardening, multi-tenant scale, and a UI are explicitly out of scope. This is a clarity-first reference others fork — not a platform.
