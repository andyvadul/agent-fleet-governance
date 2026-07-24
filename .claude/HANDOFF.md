# HANDOFF — pick up here

This file lets a fresh session (Claude Code or a person) continue exactly where the last one left off. If you're an agent working in this repo, read this first, then [`CLAUDE.md`](CLAUDE.md), then the canonical docs listed below.

## TL;DR state

- **Repo:** scaffolded, git initialized on `main`, initial commit(s) by `Andy Vadul`. Not yet pushed to GitHub — see [`PUSH_TO_GITHUB.md`](PUSH_TO_GITHUB.md) (delivered alongside the repo, not committed).
- **Series (`posts/`):** 12 weeks planned. **Week 1 published (2026-07-19; [LinkedIn](https://www.linkedin.com/pulse/kimi-k3-solved-your-token-bill-ai-risk-just-moved-up-layer-andy-vadul-m70yc/)). Week 2 published (2026-07-22; [LinkedIn](https://www.linkedin.com/pulse/copy-unit-we-govern-agent-model-andy-vadul-cxylc/)) — the long-form registry piece; video overviews live (YouTube full + native-LinkedIn short teaser, tracked in `posts/assets/VideoLinks/README.md`). Week 3 drafted.** Weeks 4–7 posts are **not written yet** (their arguments already exist as sections of `posts/source-article.md`). Lit-layer diagrams for weeks 2–6 **are generated**; the full map (week 7) exists.
- **Code (`src/`):** **module stubs with READMEs only — no implementation yet.** Every folder documents its responsibility, interface sketch, and ship week.
- **Biggest blocker before any code:** the **implementation stack (Python vs TypeScript) is undecided.** Resolve this before Week 8 (ideally before Week 7).

## Week 2 — PUBLISHED 2026-07-22 (long-form "registry" piece)

*Live: [LinkedIn Article](https://www.linkedin.com/pulse/copy-unit-we-govern-agent-model-andy-vadul-cxylc/). Video overviews live (see `posts/assets/VideoLinks/README.md`). The refinement notes below are retained for reference / future edits.*


**File:** [`posts/week-02-agent-is-the-unit.md`](../posts/week-02-agent-is-the-unit.md) · **Cover:** `posts/assets/architecture-week02.png` (Agent Fleet lit · STEP 1 OF 6) · **~1,080 words**, long-form Article like Week 1 · **byline 2026-07-22**.

**The arc:**
1. The governed unit is the **actor** (agent), not the model — it acts, composes (A2A), carries standing authority.
2. "Register everything" = **three registries bound by lineage**: **agents** (what acts), **tools / MCP** (what it reaches), **models** (provenance is a compliance artifact — rent a frontier model → register by version + use; distill your own → full lineage). Kicker: an agent registry that names the agent but not the model can't answer *"which of my actors were running on it?"*
3. **Market survey across all three registry classes**, each with a walled *and* a neutral option — agents: AWS Agent Registry / MS Agent 365 / AGNTCY; MCP: official MCP Registry / Docker / Databricks MCP Services; models: MLflow / Unity Catalog / SageMaker·Vertex·Azure ML / Hugging Face.
4. **Two gaps** the "registry for all" closes: *cross-cloud* (whose registry is the source of truth) + *cross-class* (the three don't join). Payoff: **"Nobody sells that join. It's what this series is going to build."**

**Takeaway:** "You don't register a model. You register an actor: the agent, the models it runs on, the tools it can reach, all joined by lineage… spans every cloud *and answers to no single vendor.*" · **CTA → Week 3** (routing = safety).

**Verified market facts (2026-07-22 — full scan in [`posts/references/registry-market-scan.md`](../posts/references/registry-market-scan.md)):** MS **Agent 365** already ships cross-cloud registry *sync* (GA; sync preview) → "nobody sells it" was retired, and the claim reframed to *whose registry is the source of truth*. **AWS Agent Registry** preview; **Databricks Unity AI Gateway** GA. **Re-verify before relying — fast-moving.**

**House style:** the post uses **no em-dashes** (a reformat strips them; using them causes edit/format churn). Commas / colons / periods only in post prose. Internal docs (`references/`, `series-plan.md`, this file) keep em-dashes.

**Aligned to decision records:** D1 (register everything = agent + MCP + model), D2 (registration ≠ discoverability); open **O1** (registry placement), **O3** (discovery scoping), **O6** (cross-cloud). **Week 8 pays it off** = the reference `registry/` that migrates + syncs across vendor registries, the open answer to Agent 365.

**Still to refine (office):**
- Optional edge: the earlier draft ended the Agent 365 beat with *"it doesn't dissolve the walls, it builds a taller one around them"* — cut in the troika restructure. Re-add if you want more bite.
- Re-sync the `series-plan.md` Week 2 entry to the troika framing (minor drift — it still reads the older agent-registry list).
- Optional: one concrete registry example to push toward ~1,150 words.

## What this project is

An open-source, pluggable **governance layer for a fleet of AI agents** — plus the 12-week "Open Ground" essay series that argues why it must exist. Thesis: cheap models made intelligence a commodity, but you deploy *agents* (model + tools + memory + autonomy), and governing a fleet of agents — registry, identity, lineage, routing-as-safety, runtime monitoring — is the unsolved part. The repo holds both the writing (`posts/`) and the reference code (`src/`).

## Positioning — the series' spine (established Week 1)

The thesis sharpened during Week 1 drafting: governing a fleet of agents is an **integration problem, not a build problem.** The components already ship per-vendor in silos (gateways, token metering, runtime monitoring, drift detection, A2A brokers); the missing piece is the **seam** that joins them into one governed, portable, end-to-end view. So this repo is **not "another governance tool"** — it's the **vendor-neutral assembly/integration reference** across clouds.

Trigger: Databricks shipped **Unity AI Gateway** (~2026-07-05), joined by Anthropic's InfoSec gateway, Kong, and the clouds — so "you can't buy it yet" is retired. Reframe: each vendor gateway governs its **own walled universe**; the **open, cross-cloud, forkable** layer — plus the genuinely unsolved parts (non-MCP / dynamic agent behaviour, cross-cloud portability; ADR O9) — is what's still open ground.

**Audience frame to carry through Weeks 2–12:** Week 1's CTA sorts readers into **"walled garden" vs. "stitching across clouds."** Frame the Week 7 reveal and the build weeks as **assembly over open standards (MCP, A2A)**, not from-scratch builds.

**Diagram's role:** the architecture map *is* that seam, made visible. Week 1 = hero only (the ungoverned-fleet problem); the map assembles Weeks 2–6 (one lit layer each), full reveal Week 7, code annotations 8–12. Don't show the map in Week 1 — the article only teases it, which is what preserves the Week 7 reveal.

## Canonical docs (read in this order)

1. `posts/series-plan.md` — the full 12-week plan: each week's title, one idea, hook, takeaway, CTA, and which map layer lights up. **The single source of truth for the series.**
2. `posts/source-article.md` — the full essay all concept posts derive from. Weeks 4–7 are extractions/expansions of its sections — adapt from here, don't re-derive.
3. `ROADMAP.md` — the execution tracker (all 12 weeks + open decisions).
4. `src/README.md` — architecture overview + design principles for the code.
5. `README.md` — the public face of the repo.

## Done ✅

- Repo structure, README, LICENSE (MIT), CONTRIBUTING, .gitignore, ROADMAP (all 12 wks).
- Posts: **weeks 1 & 2 published (2026-07-19, 2026-07-22)**; week 3 drafted (+ hooks). Series plan + source essay in place.
- Diagrams: master map (`architecture.svg/.png`), hero, and lit-layer variants weeks 2–6. Render scripts are path-independent and reproducible.
- `src/` module stubs, each with a README (responsibility + interface sketch + ship week).

## Not started / in progress ▢

- **Posts:** weeks 4, 5, 6, 7 (arguments exist in `source-article.md`).
- **Stack decision:** Python vs TypeScript.
- **All `src/` implementation** (weeks 8–12).

## Immediate next actions (in order)

1. **Draft weeks 4–7 posts.** Use the voice + structure below; pull each argument from the matching section of `source-article.md` **and its decision-record anchor** (see the `series-plan.md` alignment crosswalk). Attach the already-generated `architecture-week0N.png` (week 7 uses the full `architecture.png`).
2. **Decide the stack** (recommendation: **Python** — broadest reach in the agent/MCP ecosystem). Then scaffold `src/` for real (package manifest, module skeletons matching the existing READMEs).
3. **Week 8 — implement `src/registry/`** per its README and the sharpened scope: register agents/tools/models + lineage, *and* the cross-registry migrate-and-sync layer (the open answer to Agent 365 — see `series-plan.md` Week 8). File/SQLite reference store behind a swappable interface.
4. Continue per `ROADMAP.md` Phase II.

## Voice & post conventions (match weeks 1–3)

- **One idea per post**, ~500–700 words. Confident, rigorous, honest about what's unresolved. **No hype.**
- **Structure:** hook (first ~3 lines, must land before LinkedIn's "…see more" fold) → the turn → 3–5 short beats → a single quotable **takeaway line** → **CTA to next week** → `#GovernableIntelligence`.
- **Plain-language lead; terms in support.** Introduce agents/actions/tools in plain English; bring in MCP / A2A / three-lane gateway as the underlying mechanics, not the opener.
- **Own the idea.** Reference other commentary tangentially, never by name (the series is Andy's thesis, not a reply to anyone).
- Each drafted post file ends with a separate "Hook (before the fold)" block — keep that pattern.

## Diagram pipeline

- **Tooling:** Node + [`sharp`](https://www.npmjs.com/package/sharp) (`npm i sharp`). Scripts in `posts/assets/render/`, path-independent (resolve via `__dirname`).
- `render.js` → `hero.png` + `architecture.png` from the SVGs.
- `mkstep.js` → the lit-layer variants. Each week is a `make(name, caption, holes)` call; `holes` are `[x,y,w,h]` highlight rectangles on the **1500×1080** `architecture.svg` canvas that stay bright while everything else dims. `[0,0,1500,100]` keeps title/subtitle bright. Weeks 2–6 are already configured; week 7 is the undimmed full map.
- To edit the master diagram itself, edit `architecture.svg` then re-run both scripts.

## Code design (from `src/README.md`)

- **Pluggable sidecar** — the agent does not change; it routes *through* the layer.
- Flow: **Registry** (visibility + lineage) → **three-lane Gateway** (`agent→tool` MCP, `agent→agent` A2A, `agent→model` AI-LLM; identity carried end-to-end) → **eval** (OOD/confidence + escalation-to-teacher) → **observability** (action audit + off-path detection).
- **Open standards** (MCP, A2A); provider-agnostic; **gateway off the hot path** (short-lived scoped token, then direct). **Reference-quality, not production.**

## Environment notes

- This was assembled in a cloud sandbox. Locally: `npm i sharp` to render diagrams. No other build step exists yet (stack undecided).
- **Git:** branch `main`; commit author `Andy Vadul <andy@vadul.com>`. If your GitHub email differs, `git commit --amend --reset-author --no-edit` before pushing, or add the email to your GitHub account.
- To push: follow `PUSH_TO_GITHUB.md` (private repo; flip public at the Week 7 reveal).
