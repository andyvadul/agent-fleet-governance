# Open Ground — the series

A 12-part build-in-public run (13 posts — Part 6 splits into **6a** / **6b**), one part published per week: the argument that governing a fleet of agents is the unsolved problem (Parts 1–7), then building a pluggable governance layer for it, one component per part (Parts 8–12).

**Thesis:** Cheap intelligence is nearly solved. Governable intelligence is still open ground.
**Tag:** #GovernableIntelligence · **Plan:** [series-plan.md](series-plan.md) · **Source essay:** [source-article.md](source-article.md)

## Index & status

> **Order & titles are derived from [`series-plan.md`](series-plan.md) — the single source of truth.** Change the part order or a part's idea there first, then re-sync this table. This table carries only the public-facing view (title, idea, visual, status); the strategy, decision-record anchors, and reveal tactics live in the plan.

| Part | Post | Idea | Visual | Status |
|----|------|------|--------|--------|
| 1 | [Manifesto](part-01-manifesto.md) | You deploy agents, not models | `hero.png` | [posted 2026-07-19](https://www.linkedin.com/pulse/kimi-k3-solved-your-token-bill-ai-risk-just-moved-up-layer-andy-vadul-m70yc/) |
| 2 | [The unit is the agent](part-02-agent-is-the-unit.md) | Register actors, not models | `architecture-part02.png` | [posted 2026-07-22](https://www.linkedin.com/pulse/copy-unit-we-govern-agent-model-andy-vadul-cxylc/) |
| 3 | [The gateway](part-03-the-gateway.md) | Carry the person, not just the prompt (MCP + A2A) | `architecture-part03.png` | [posted 2026-07-29](https://www.linkedin.com/pulse/gateway-agent-has-carry-person-just-prompt-andy-vadul-nhofc/) |
| 4 | [Routing is a safety decision](part-04-routing-is-a-safety-decision.md) | Model routing is agent behavior (safety, not cost) + provenance | `architecture-part04.png` | [posted 2026-08-08](https://www.linkedin.com/pulse/routing-model-inside-agent-safety-decision-andy-vadul-vvqee/) |
| 5 | [Confidence, OOD & escalation](part-05-confidence-ood-escalation.md) | Evaluate in production; escalate to the teacher, to a human, and know the kill switch | `heropart5.png` · `architecture-part05.png` | [posted 2026-08-20](https://www.linkedin.com/pulse/cheap-model-fine-until-isnt-confidence-escalation-andy-vadul-mt3sc/) |
| 6a | Agents drift off the path | Off-path detection; allow-and-observe, not lockdown | *(observability lit)* | drafted |
| 6b | Agents get pushed off the path | Prompt injection: treat what an agent reads as content, not commands | *(observability + gateway)* | drafted |
| 7 | The whole map (full reveal) | Cost, policy, risk & ownership; build in the open | `architecture.png` (full) | drafted |
| 8 | The Registry | Neutral registry, synced across clouds — the open answer to Agent 365 | *(registry + agents · code)* | drafted |
| 9 | The Gateway, lanes 1 & 2 | MCP proxy + A2A broker; untrusted-content defense | *(gateway + MCP · code)* | drafted |
| 10 | The Gateway, lane 3 | Model router + identity + metering (cost & value) | *(models + costing · code)* | drafted |
| 11 | Runtime eval & observability | OOD → escalate, action audit, off-path + kill switch | *(eval + observability · code)* | drafted |
| 12 | Ship it | The assembled pluggable, forkable layer (PDF carousel) | `architecture.png` (carousel) | drafted |

*Build parts 8–12: module + workstream detail in [ROADMAP](../ROADMAP.md).*

## Assets

`assets/` holds the finished images plus their editable sources:

- `hero.svg` / `hero.png` — Part 1 hero (1200×627, LinkedIn ratio).
- `heropart2-mobile.svg` / `heropart2-mobile.png` — **Part 2 feed image: portrait 4:5 (1080×1350), mobile-first.** The single image to upload (LinkedIn scales one image to all devices; this stays legible on a phone).
- `heropart2.svg` / `heropart2.png` — Part 2 landscape hero (1200×627): "We register an actor, not a model." Use as the Article cover / link-preview card.
- `architecture-part02.svg` / `.png` — the **Part 2 frame** of the fill-in map: columnar governance layer (Registry lit; Gateway / Runtime Eval / Observability / Costing & Policies greyed) over a resource layer (Agents as a card-deck fleet, MCP Servers, Models/LLMs). **Current authority for the new design.**
- `architecture.svg` / `architecture.png` — the columnar **full-reveal master** (all five governance boxes + all three resource columns lit; the Part 7 state). Rebuilt to match the Part 2 design.
- `heropart3-mobile.svg` / `heropart3-mobile.png` — **Part 3 feed image: portrait 4:5 (1080×1350), mobile-first.** Stepper "PART 3 OF 12 · THE GATEWAY"; headline "We carry the person, not just the prompt"; Gateway lit in the strip (Registry marked done), MCP Servers row lit.
- `architecture-part03.svg` / `.png` — the **Part 3 frame** of the fill-in map: Registry marked done (✓ Part 2), **Gateway** lit as the focus (three lanes + identity end-to-end), **MCP Servers** column lit (internal / vendor tiers); Runtime Eval / Observability / Costing and the Models column greyed. Re-cut on the columnar design (replaces the old horizontal variant).
- `heropart4-mobile.svg` / `heropart4-mobile.png` — **Part 4 feed image: portrait 4:5 (1080×1350), mobile-first.** Stepper "PART 4 OF 12 · MODELS / LLMs"; headline "Routing the model is a safety decision"; Registry + Gateway marked done in the strip; **Models / LLMs row lit** (`● PART 4`).
- `heropart4.svg` / `heropart4.png` — Part 4 landscape hero (1200×627): agent → AI-LLM lane → teacher/student portfolio, escalation at the edge dashed. Use as link-preview card / audio wrap.
- `architecture-part04.svg` / `.png` — the **Part 4 frame** of the fill-in map: Registry ✓ Part 2 and Gateway ✓ Part 3 marked done (AI-LLM lane flagged "this part"), **Models / LLMs column lit** as the focus — frontier teacher + distilled student with the amber escalate-at-the-edge arrow; Runtime Eval teased "lights up next part"; runtime path 1-2-3 re-pointed at the model lane, planes note in the legend.
- `heropart5.svg` / `heropart5.png` — **Part 5 landscape hero (1200×627) — the Article cover/lead image.** Student → the check → three ways back (teacher / human / stop), the two signals labelled on the gate. Portrait covers crop badly on publish, so from Part 5 the landscape hero leads the Article; it also serves as link-preview card and audio wrap.
- `heropart5-mobile.svg` / `heropart5-mobile.png` — **Part 5 feed image for the teaser post: portrait 4:5, rendered at 2× (2160×2700) so LinkedIn's downscale stays crisp.** Stepper "PART 5 OF 12 · RUNTIME EVAL"; headline "A cheap model is fine until it isn't"; **Runtime Eval lit in the strip** (`● PART 5`, Registry + Gateway done); two signal cards, three hand-back cards, kicker "Evaluate in production, not at launch."
- `architecture-part05.svg` / `.png` — the **Part 5 frame** of the fill-in map: Registry ✓ Part 2, Gateway ✓ Part 3 (all three lanes ticked, model lane noted as Part 4), **Runtime Eval lit** as the focus (calibrated confidence · out-of-distribution · escalate teacher/human/stop, every hand-back logged); Observability teased "lights up next part". Lower half re-cut for this part: agent mid-request → the two signal cards (hot path) → the three ways back, with thresholds-set-once dashed down from the lit box.
- `render/` — SVG→PNG scripts. `render.js` renders the heroes/master; `part05.js` renders the Part 5 set (copy it per part); `mkstep.js` is the old dim-mask lit-layer generator (predates the columnar redesign). Node + `sharp`.

## Posting checklist (per part)

1. Polish the post; confirm the pre-fold hook lands in the first 3 lines.
2. Two images, two jobs (revised at Part 5 — portrait covers crop badly on publish): use the **landscape hero** (`heropart5.png`) as the **Article cover / lead image** and the link-preview card; use the **portrait 4:5 image** (`heropart5-mobile.png`) as the single feed image on the **teaser post** that links to the Article, where it must read on mobile. Render portraits at 2× so LinkedIn's downscale stays crisp. The dense landscape map goes *inside* the Article (tap to zoom). (Part 12 ships as a PDF carousel instead.)
3. *(optional) Audio overview for commuters:* generate a NotebookLM Audio Overview from the post, review it for accuracy, then wrap the mp3 with the hero still as an mp4 and post as **native LinkedIn video** (or link a YouTube upload). LinkedIn can't embed audio inline. Drop the link into the post's `🎬 Watch` callout.
4. **Post Wednesdays at 3:00 PM ET** — the standing weekly slot (consistency > volume). Block **3–5 PM ET to reply live**: LinkedIn's 2026 algorithm weights comment velocity in the first ~60 minutes, so the two-camps replies you work in that window drive the post's reach. Put the article/repo link in the first comment, not the body (LinkedIn reach).
5. Update this table's **Status** to `posted` with the date + URL.
