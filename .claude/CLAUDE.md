# CLAUDE.md — project memory

Guidance for AI agents (e.g. Claude Code) working in this repo. Claude Code loads this file automatically.

## What this is

`agent-fleet-governance` — an open-source **pluggable governance layer for a fleet of AI agents** (`src/`) plus the 12-part "Open Ground" essay series that argues for it (`posts/`). Author: Andy Vadul.

Thesis: cheap models solved cost; you deploy *agents* (model + tools + memory + autonomy), and governing a fleet of them is the open problem — registry, identity, lineage, routing-as-safety, runtime monitoring.

## Start here

**Read [`HANDOFF.md`](HANDOFF.md) for current state and the next concrete actions.** Then, as needed:
- `posts/series-plan.md` — source of truth for the series
- `posts/source-article.md` — the full argument (Parts 4–7 posts derive from its sections)
- `ROADMAP.md` — 12-part tracker + open decisions
- `src/README.md` — architecture + design principles

## Repo map

```
posts/        the series — one folder of posts + assets (render scripts, diagrams)
src/          the governance layer — module stubs, each with a README
  registry/   agents, tools, models + lineage            (Part 8)
  gateway/    three lanes: mcp/ a2a/ ai_llm/ + identity   (Parts 9–10)
  eval/       OOD/confidence + escalation-to-teacher       (Part 11)
  observability/  action audit + off-path detection        (Part 11)
```

## Conventions

**Posts:** one idea each, published as long-form LinkedIn Articles the size of Part 1 (~1,100-word body) — don't compress key arguments into one-liners; give the objection-and-answer beats room. Hook in the first 3 lines; plain-language lead with MCP/A2A/three-lane as support; a single quotable takeaway; CTA to next part; `#GovernableIntelligence`. Match the tone of Parts 1–3 (rigorous, honest, no hype). Own the idea — reference others tangentially, never by name.

**Code:** pluggable sidecar (the agent doesn't change); open standards (MCP, A2A); provider-agnostic; gateway off the hot path; reference-quality over production-complete. Follow each module's README as its spec.

**Diagrams:** `node posts/assets/render/mkstep.js` (needs `sharp`). Edit `holes` in a part's `make(...)` call to retune what lights up (1500×1080 canvas).

## Hard constraints

- **Stack is decided: Python** (2026-08-08; see Decisions in `ROADMAP.md`). Build order: the three contracts in `src/contracts/` (grant, audit event, registry record) come before any module — modules are adapters around them.
- **Do not push or change remotes** without the author's say-so. The repo is **public** (since 2026-08-22): every push is immediately visible to everyone. Never commit the gitignored private material (`posts/feedback/`, the private files under `posts/references/`, `docs/gartner/`).
- Keep `posts/README.md` and `ROADMAP.md` status columns in sync when a post/module changes state.
