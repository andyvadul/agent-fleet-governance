# HANDOFF — pick up here

This file lets a fresh session (Claude Code or a person) continue exactly where the last one left off. If you're an agent working in this repo, read this first, then [`CLAUDE.md`](CLAUDE.md), then the canonical docs listed below.

## TL;DR state (updated 2026-08-22)

- **Repo:** **public** on GitHub (`andyvadul/agent-fleet-governance`) since 2026-08-22. The redaction pass + history purge completed and verified the same day: private reference docs and the Part 1 feedback transcript are gone from tree *and* history; local copies remain on the author's machine, gitignored (`posts/feedback/`, the private files under `posts/references/`, `docs/gartner/`) — never commit them.
- **Series (`posts/`):** **Parts 1–5 published** (Part 5: 2026-08-20, [LinkedIn](https://www.linkedin.com/pulse/cheap-model-fine-until-isnt-confidence-escalation-andy-vadul-mt3sc/)). **Parts 6–12 drafted** at Part-1 size. Build posts 8–12 were aligned to the build spec on 2026-08-09 (contracts spine, thin reference lanes, IdP tie-in, two-plane/sidecar, demo cast, governed deny, failover-vs-escalation).
- **Stack decided: Python** (2026-08-08; ROADMAP Decisions). **Implementation spec: [`src/BUILD-SPEC.md`](../src/BUILD-SPEC.md)** — §10 holds 19 pinned design resolutions. Kiro specs in `.kiro/specs/agent-fleet-governance/` (requirements / design / tasks) are **reviewed and approved**; contracts in `src/contracts/*.schema.json` are **authoritative** (code conforms to schemas, never the reverse).
- **Build:** Kiro executes tasks from 1.1, starting ~2026-08-10. Milestone checkpoints gate at **1.22 / 2.8 / 3.11 / 4.14 / 5.6** — review each before the next milestone opens. The demo cast builds **first** (M1), including the ungoverned baseline; `run_demo.py` grows steps each milestone.

## Next concrete actions

1. **Kick off Kiro** at task 1.1: *"Specs approved as committed. Execute tasks in order from 1.1; stop at each milestone checkpoint for review."*
2. **Review the M1 checkpoint** (contracts + registry + demo cast + ungoverned baseline) — target: registry demoable before Part 7 publishes (~2026-09-02), since its CTA promises "first up: the registry."
3. **Style pass before Parts 8–12 publish:** the 2026-08-09 alignment edits introduced em-dashes into post prose; the Part-2-era house style avoided them in posts (they're acceptable per the author, but normalize per-part during each pre-publish pass for consistency).
4. **Part 7 publish note:** the repo is already public (flipped 2026-08-22, ahead of the reveal), so Part 7's "repo flips public with this post" beat becomes "the repo is live — link it in the first comment." Adjust the draft's framing during its pre-publish pass.

## Part 2 — PUBLISHED 2026-07-22 (long-form "registry" piece)

*Live: [LinkedIn Article](https://www.linkedin.com/pulse/copy-unit-we-govern-agent-model-andy-vadul-cxylc/). Video overviews live (see `posts/assets/VideoLinks/README.md`). The refinement notes below are retained for reference / future edits.*


**File:** [`posts/part-02-agent-is-the-unit.md`](../posts/part-02-agent-is-the-unit.md) · **Cover:** `posts/assets/architecture-part02.png` (Agent Fleet lit · STEP 1 OF 6) · **~1,080 words**, long-form Article like Part 1 · **byline 2026-07-22**.

**The arc:**
1. The governed unit is the **actor** (agent), not the model — it acts, composes (A2A), carries standing authority.
2. "Register everything" = **three registries bound by lineage**: **agents** (what acts), **tools / MCP** (what it reaches), **models** (provenance is a compliance artifact — rent a frontier model → register by version + use; distill your own → full lineage). Kicker: an agent registry that names the agent but not the model can't answer *"which of my actors were running on it?"*
3. **Market survey across all three registry classes**, each with a walled *and* a neutral option — agents: AWS Agent Registry / MS Agent 365 / AGNTCY; MCP: official MCP Registry / Docker / Databricks MCP Services; models: MLflow / Unity Catalog / SageMaker·Vertex·Azure ML / Hugging Face.
4. **Two gaps** the "registry for all" closes: *cross-cloud* (whose registry is the source of truth) + *cross-class* (the three don't join). Payoff: **"Nobody sells that join. It's what this series is going to build."**

**Takeaway:** "You don't register a model. You register an actor: the agent, the models it runs on, the tools it can reach, all joined by lineage… spans every cloud *and answers to no single vendor.*" · **CTA → Part 3** (the gateway).

**Verified market facts (2026-07-22 — full scan in [`posts/references/registry-market-scan.md`](../posts/references/registry-market-scan.md)):** MS **Agent 365** already ships cross-cloud registry *sync* (GA; sync preview) → "nobody sells it" was retired, and the claim reframed to *whose registry is the source of truth*. **AWS Agent Registry** preview; **Databricks Unity AI Gateway** GA. **Re-verify before relying — fast-moving.**

**House style:** the post uses **no em-dashes** (a reformat strips them; using them causes edit/format churn). Commas / colons / periods only in post prose. Internal docs (`references/`, `series-plan.md`, this file) keep em-dashes.

**Aligned to decision records:** D1 (register everything = agent + MCP + model), D2 (registration ≠ discoverability); open **O1** (registry placement), **O3** (discovery scoping), **O6** (cross-cloud). **Part 8 pays it off** = the reference `registry/` that migrates + syncs across vendor registries, the open answer to Agent 365.

**Still to refine (office):**
- Optional edge: the earlier draft ended the Agent 365 beat with *"it doesn't dissolve the walls, it builds a taller one around them"* — cut in the troika restructure. Re-add if you want more bite.
- Re-sync the `series-plan.md` Part 2 entry to the troika framing (minor drift — it still reads the older agent-registry list).
- Optional: one concrete registry example to push toward ~1,150 words.

## What this project is

An open-source, pluggable **governance layer for a fleet of AI agents** — plus the 12-part "Open Ground" essay series that argues why it must exist. Thesis: cheap models made intelligence a commodity, but you deploy *agents* (model + tools + memory + autonomy), and governing a fleet of agents — registry, identity, lineage, routing-as-safety, runtime monitoring — is the unsolved part. The repo holds both the writing (`posts/`) and the reference code (`src/`).

## Positioning — the series' spine (established Part 1)

The thesis sharpened during Part 1 drafting: governing a fleet of agents is an **integration problem, not a build problem.** The components already ship per-vendor in silos (gateways, token metering, runtime monitoring, drift detection, A2A brokers); the missing piece is the **seam** that joins them into one governed, portable, end-to-end view. So this repo is **not "another governance tool"** — it's the **vendor-neutral assembly/integration reference** across clouds.

Trigger: Databricks shipped **Unity AI Gateway** (~2026-07-05), joined by Anthropic's InfoSec gateway, Kong, and the clouds — so "you can't buy it yet" is retired. Reframe: each vendor gateway governs its **own walled universe**; the **open, cross-cloud, forkable** layer — plus the genuinely unsolved parts (non-MCP / dynamic agent behaviour, cross-cloud portability; ADR O9) — is what's still open ground.

**Audience frame to carry through Parts 2–12:** Part 1's CTA sorts readers into **"walled garden" vs. "stitching across clouds."** Frame the Part 7 reveal and the build weeks as **assembly over open standards (MCP, A2A)**, not from-scratch builds.

**Diagram's role:** the architecture map *is* that seam, made visible. Part 1 = hero only (the ungoverned-fleet problem); the map assembles Parts 2–6 (one lit layer each), full reveal Part 7, code annotations 8–12. Don't show the map in Part 1 — the article only teases it, which is what preserves the Part 7 reveal.

## Canonical docs (read in this order)

1. `posts/series-plan.md` — the full 12-part plan: each part's title, one idea, hook, takeaway, CTA, and which map layer lights up. **The single source of truth for the series.**
2. `posts/source-article.md` — the full essay all concept posts derive from. Parts 4–7 are extractions/expansions of its sections — adapt from here, don't re-derive.
3. `ROADMAP.md` — the execution tracker (all 12 parts + open decisions).
4. `src/README.md` — architecture overview + design principles for the code.
5. `README.md` — the public face of the repo.

## Done ✅

- Repo structure, README, LICENSE (MIT), CONTRIBUTING, .gitignore, ROADMAP (all 12 wks).
- Posts: **Parts 1 & 2 published (2026-07-19, 2026-07-22)**; Part 3 drafted (+ hooks). Series plan + source essay in place.
- Diagrams: master map (`architecture.svg/.png`), hero, and lit-layer variants Parts 2–6. Render scripts are path-independent and reproducible.
- `src/` module stubs, each with a README (responsibility + interface sketch + ship week).

## Not started / in progress ▢

- **Posts:** Parts 4, 5, 6, 7 (arguments exist in `source-article.md`).
- **Stack decision:** Python vs TypeScript.
- **All `src/` implementation** (Parts 8–12).

## Immediate next actions (in order)

1. **Draft Parts 4–7 posts.** Use the voice + structure below; pull each argument from the matching section of `source-article.md` **and its decision-record anchor** (see the `series-plan.md` alignment crosswalk). Attach the already-generated `architecture-week0N.png` (Part 7 uses the full `architecture.png`).
2. **Decide the stack** (recommendation: **Python** — broadest reach in the agent/MCP ecosystem). Then scaffold `src/` for real (package manifest, module skeletons matching the existing READMEs).
3. **Part 8 — implement `src/registry/`** per its README and the sharpened scope: register agents/tools/models + lineage, *and* the cross-registry migrate-and-sync layer (the open answer to Agent 365 — see `series-plan.md` Part 8). File/SQLite reference store behind a swappable interface.
4. Continue per `ROADMAP.md` Phase II.

## Voice & post conventions (match Parts 1–3)

- **One idea per post**, ~500–700 words. Confident, rigorous, honest about what's unresolved. **No hype.**
- **Structure:** hook (first ~3 lines, must land before LinkedIn's "…see more" fold) → the turn → 3–5 short beats → a single quotable **takeaway line** → **CTA to next part** → `#GovernableIntelligence`.
- **Plain-language lead; terms in support.** Introduce agents/actions/tools in plain English; bring in MCP / A2A / three-lane gateway as the underlying mechanics, not the opener.
- **Own the idea.** Reference other commentary tangentially, never by name (the series is Andy's thesis, not a reply to anyone).
- Each drafted post file ends with a separate "Hook (before the fold)" block — keep that pattern.

## Diagram pipeline

- **Tooling:** Node + [`sharp`](https://www.npmjs.com/package/sharp) (`npm i sharp`). Scripts in `posts/assets/render/`, path-independent (resolve via `__dirname`).
- `render.js` → `hero.png` + `architecture.png` from the SVGs.
- `mkstep.js` → the lit-layer variants. Each part is a `make(name, caption, holes)` call; `holes` are `[x,y,w,h]` highlight rectangles on the **1500×1080** `architecture.svg` canvas that stay bright while everything else dims. `[0,0,1500,100]` keeps title/subtitle bright. Parts 2–6 are already configured; Part 7 is the undimmed full map.
- To edit the master diagram itself, edit `architecture.svg` then re-run both scripts.

## Code design (from `src/README.md`)

- **Pluggable sidecar** — the agent does not change; it routes *through* the layer.
- Flow: **Registry** (visibility + lineage) → **three-lane Gateway** (`agent→tool` MCP, `agent→agent` A2A, `agent→model` AI-LLM; identity carried end-to-end) → **eval** (OOD/confidence + escalation-to-teacher) → **observability** (action audit + off-path detection).
- **Open standards** (MCP, A2A); provider-agnostic; **gateway off the hot path** (short-lived scoped token, then direct). **Reference-quality, not production.**

## Environment notes

- This was assembled in a cloud sandbox. Locally: `npm i sharp` to render diagrams. No other build step exists yet (stack undecided).
- **Git:** branch `main`; commit author `Andy Vadul <andy@vadul.com>`. If your GitHub email differs, `git commit --amend --reset-author --no-edit` before pushing, or add the email to your GitHub account.
- To push: `git push origin main`. The repo is **public** (since 2026-08-22) — anything pushed is immediately visible to everyone; keep the gitignored private material local.
