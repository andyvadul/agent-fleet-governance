# Open Ground — the series

A 12-part build-in-public run, one part published per week: the argument that governing a fleet of agents is the unsolved problem (Parts 1–7), then building a pluggable governance layer for it, one component per part (Parts 8–12).

**Thesis:** Cheap intelligence is nearly solved. Governable intelligence is still open ground.
**Tag:** #GovernableIntelligence · **Plan:** [series-plan.md](series-plan.md) · **Source essay:** [source-article.md](source-article.md)

## Index & status

| Part | Post | Idea | Visual | Status |
|----|------|------|--------|--------|
| 1 | [Manifesto](week-01-manifesto.md) | You deploy agents, not models | `hero.png` | [posted 2026-07-19](https://www.linkedin.com/pulse/kimi-k3-solved-your-token-bill-ai-risk-just-moved-up-layer-andy-vadul-m70yc/) |
| 2 | [The unit is the agent](week-02-agent-is-the-unit.md) | Register actors, not models | `architecture-week02.png` | drafted |
| 3 | [Routing is a safety decision](week-03-routing-is-a-safety-decision.md) | Model routing = agent behavior | `architecture-week03.png` | drafted |
| 4 | Distillation makes you a manufacturer | Lineage = compliance artifact | *(registry lit)* | planned |
| 5 | Agents leave the path | Runtime behavior monitoring | *(eval/monitoring lit)* | planned |
| 6 | Run where the data lives | Identity carried end-to-end | *(gateway + data lit)* | planned |
| 7 | The whole map | Reveal + "building in the open" | `architecture.png` (full) | planned |
| 8–12 | Build & ship | see [ROADMAP](../ROADMAP.md) | *(lit + code)* | planned |

## Assets

`assets/` holds the finished images plus their editable sources:

- `hero.svg` / `hero.png` — Part 1 hero (1200×627, LinkedIn ratio).
- `heroweek2.svg` / `heroweek2.png` — Part 2 text hero (1200×627): "We register an actor, not a model."
- `architecture-week02.svg` / `.png` — the **Part 2 frame** of the fill-in map: columnar governance layer (Registry lit; Gateway / Runtime Eval / Observability / Costing & Policies greyed) over a resource layer (Agents as a card-deck fleet, MCP Servers, Models/LLMs). **Current authority for the new design.**
- `architecture.svg` / `architecture.png` + `architecture-week03.png` — the older horizontal master map and its lit-layer variant (pre-redesign; not yet re-cut to the columnar design — see [`series-plan.md`](series-plan.md)).
- `render/` — SVG→PNG scripts. `render.js` renders the heroes/master; `mkstep.js` is the old dim-mask lit-layer generator (predates the columnar redesign). Node + `sharp`.

## Posting checklist (per week)

1. Polish the post; confirm the pre-fold hook lands in the first 3 lines.
2. Attach that week's image (hero for Wk 1; the lit-layer map thereafter).
3. **Post Wednesdays at 3:00 PM ET** — the standing weekly slot (consistency > volume). Block **3–5 PM ET to reply live**: LinkedIn's 2026 algorithm weights comment velocity in the first ~60 minutes, so the two-camps replies you work in that window drive the post's reach. Put the article/repo link in the first comment, not the body (LinkedIn reach).
4. Update this table's **Status** to `posted` with the date + URL.
