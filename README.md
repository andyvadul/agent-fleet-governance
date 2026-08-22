# Agent Fleet Governance Layer

> **Cheap intelligence is nearly solved. Governable intelligence is still open ground.**

An open-source **reference implementation of a pluggable governance layer for a fleet of AI agents** — and the essay series that argues why it needs to exist.

Kimi K3 and its successors turned cheap intelligence into a commodity. But in production you don't deploy a model — you deploy an **agent**: a model handed tools, memory, a goal, and the leeway to act on its own. Cheaper models make an agent cheap to *run*; they do nothing to make a fleet of agents safe to *operate*. This repo is a working answer to the operating problem.

## What's here

- **[`posts/`](posts/)** — *Open Ground*, a 12-part build-in-public series: the argument (Parts 1–7), then the build (Parts 8–12). Start with the [series index](posts/README.md).
- **[`src/`](src/)** — the governance layer itself: a registry, a three-lane gateway (agent→tool, agent→agent, agent→model), runtime evaluation, and observability. Framework- and provider-agnostic; it sits *between* agents and what they consume, without changing the agent.

## The architecture

![Agent Fleet Governance — reference architecture](posts/assets/architecture.png)

*Register everything · carry identity end-to-end · meter per model · evaluate in production.*

- **Registry** — every agent, tool, and model registered; teacher→student lineage; agent identity and standing authority.
- **Three-lane Gateway** — `agent→tool` (MCP), `agent→agent` (A2A), `agent→model` (AI-LLM: routing, failover, token metering); the end user's identity carried end-to-end.
- **Runtime Eval & Monitoring** — confidence / out-of-distribution checks → escalate to the teacher; watch off-path behavior; evaluate in production, not at launch.
- **Run where the data lives** — inference next to the data; the agent carries the initiating user's identity so it only ever acts on what they may see.

## Design stance

Open standards (MCP, A2A), provider-agnostic, sidecar deploy, reference-quality (clarity over completeness). This is a starting point to fork/give feedback and contribute and use.

## Status

Building in the open, one component a week. See **[ROADMAP.md](ROADMAP.md)** for the week-by-week build and the [series index](posts/README.md) for the writing.

**Implementation stack: Python** (decided 2026-08-08 — see the Decisions log in [ROADMAP.md](ROADMAP.md) and [ADR-001](docs/governance-docs/ADR-001-implementation-stack.md)). The contracts in [`src/contracts/`](src/contracts/) stay language-agnostic; modules are adapters around them.

## Author

**Andy Vadul** — Enterprise Architect, Applied AI & Agentic Architecture.
Series tag: **#GovernableIntelligence**

## License

[MIT](LICENSE). Fork it, break it, tell me what's missing.
