# Series plan — "Open Ground" (a 12-week LinkedIn run)

**Author:** Andy Vadul — Principal Enterprise Architect, Applied AI & Agentic Architecture
**Series name (working):** *Open Ground* · topical tag **#GovernableIntelligence**
**Cadence:** one post per week, same day/time (consistency > volume)
**Arc:** concept (weeks 1–7) → reveal the map (week 7) → build & ship the code, one component per week (weeks 8–12)
**Positioning goal:** move from "thinks clearly about AI governance" → "architected it" → "shipped the reference implementation." Aimed at the a peer institution Principal Enterprise Architect (Applied AI & Agentic) profile and broad industry credibility.

**Why 12, not 9:** the three extra weeks all go to the *build*, never the concepts. The concept posts are one-idea-tight already; splitting them thins them. But the code is what moves you from "thinker" to "builder" — and code walkthroughs are the highest-reach, most-shared posts. Giving the repo five weeks (one component each) instead of two is the whole differentiation. Cost: a 12-week unbroken commitment — mitigated by drafting all seven concept weeks ahead now.

## The visual mechanic — a map that fills in

One master architecture diagram, revealed one piece at a time. Two layers: a **governance layer** (Registry · Gateway · Runtime Eval · Observability · Costing & Policies) and the **resource layer** it governs (Agents — drawn as a card-deck to read as a *fleet* — MCP Servers, Models/LLMs). Each **Part** lights up one box and fills in its detail; boxes not yet lit sit greyed as **silent** dashed placeholders — their names show, but not when they activate, so each reveal stays a surprise (the fill-in order is the payoff, never pre-announced on the image). Parts 8–12 add code-module links under the already-lit boxes; Part 7 is the full reveal. A stepper caption **"PART n OF 12"** runs top-right — deliberately *Part*, not *Week*, so a slipped part never desyncs the labels from the calendar. One design system, twelve consistent-but-distinct frames.

**Assets (current authority):** `architecture.svg`/`.png` is now the columnar **full-reveal master** (all boxes lit — the Part 7 state); `architecture-week02.*` is the Part 2 frame; `heroweek2*.*` are the hero + mobile portrait. The old horizontal master and the `mkstep.js` dim-mask pipeline are retired for the concept frames.

## Diagram fill-in schedule (the Part sequence)

Authoritative order each box lights up and later gets code detail. A governance box and a resource column are paired per Part.

| Part | Lights up (concept) | Adds code detail (build) |
|---|---|---|
| 2 | Registry + Agents | — |
| 3 | Gateway + MCP Servers | — |
| 4 | Models / LLMs (agent→model lane) | — |
| 5 | Runtime Eval | — |
| 6 | Observability | — |
| 7 | **Costing & Policies** *(new box)* + full reveal | — |
| 8 | — | Registry + Agents |
| 9 | — | Gateway + MCP Servers |
| 10 | — | Models / LLMs + Costing & Policies |
| 11 | — | Runtime Eval + Observability |
| 12 | — | Recap — all pieces, with links back to each area |

**New since the original plan:** a fifth governance box, **Costing & Policies** (metering · cost · policy), lit in Part 7; its build detail folds into Part 10 (model metering / cost attribution).

**Per-part image format (LinkedIn serves one image, scaled to every device — no mobile/desktop switch).** Each Part ships a single **portrait 4:5** image as the one uploaded/feed image: big headline + a simplified, legible version of that Part's fill-in state (see `heroweek2-mobile.*` for Part 2). It reads on a phone *and* displays fine on desktop. The dense landscape map (`architecture-week02.*`, etc.) is **not** the feed image — it's a secondary in-Article figure (readers tap to zoom). **Part 12 is a PDF / document carousel:** swipe through the whole map one Part at a time, with links back to each area — the recap finale, and the one format where the detailed map lands legibly on mobile.

**Resolved — the component/box order is authoritative, and the concept posts are re-topiced to follow the box that lights up** (essay and reveal always tell the same story). Post subjects:

- **Part 2** — the unit is the agent; register every actor, tool & model *(drafted)*
- **Part 3** — how agents reach tools & each other: the gateway (MCP/A2A lanes, policy, credentials, **identity carried end-to-end**)
- **Part 4** — routing a cheaper model inside an agent is a **safety decision** (+ provenance/lineage)
- **Part 5** — confidence / out-of-distribution → escalate to the teacher
- **Part 6** — agents **leave the path** you drew: off-path detection
- **Part 7** — cost, metering & policy; the whole map assembled (full reveal)

Relocations from the original arc: the drafted **Part 3 ("routing is a safety decision") moves to Part 4**; the old **Part 4 distillation/lineage** folds into Part 4 (models + provenance); the old **Part 6 identity/data** folds into **Part 3** (the gateway carries the person); the old **Part 5 "leave the path"** becomes Part 6. The per-Part `Visual:` lines in the sections below (worded "STEP n OF 6") are superseded by the schedule above.

---

## Alignment to the decision records — the series *is* the open ground

Every week maps to the internal decision records in [`references/`](references/) (PAT-20260616, ADR-20260618): the **agreed decisions (D1–D11)** the fleet can build on, the **open decisions (O1–O15)** still unresolved, and the **PoC workstreams (WS1–WS6)**. The intent is that **writing a week and doing the underlying architecture work are one effort**: a concept post makes the public case for an agreed decision; a build week ships a reference answer that closes or informs an open item and its workstream.

| Week | Post | Argues for (D) | Maps to open (O) | Build (WS) |
|---|---|---|---|---|
| 1 | Cost solved; governance is *integration*, not build | D7 | O9 + cross-cloud portability | — |
| 2 | Agent is the unit — registry-for-all concept + market (walled gardens) | D1, D2 | O1, O3, O6 | → WS1 |
| 3 | Routing a model inside an agent is a safety decision | D5 | eval/escalation gap (design ahead of tooling) | → WS3 |
| 4 | Distillation makes you the manufacturer of an actor (lineage) | D1 | O1 | → WS1 |
| 5 | Agents leave the path you drew — runtime monitoring | D8 | **O9** (flagship), O10 | → WS6 |
| 6 | Run the agent where the data lives — carry the person | D3, D4 | O8 | → WS2 |
| 7 | The whole map (reveal) | D1–D11 assembled | O1–O15 = the open ground | — |
| 8 | The Registry — migrate + sync across vendor registries | D1, D2 | O1, O6 | WS1 |
| 9 | Gateway lanes 1 & 2 (agent→tool MCP, agent→agent A2A) | D3, D5, D10 | O11 | WS2, WS4 |
| 10 | Gateway lane 3 (agent→model) + identity | D4, D5, D6 | O4, O8 | WS3 |
| 11 | Runtime eval, escalation & observability | D8 | **O9**, O10 | WS6 |
| 12 | Ship the assembled layer | D1–D11 realized | O14 (adoption) | WS1–WS6 |

**O9 — governing non-MCP / dynamic agent behaviour — is the spine of the "open ground" claim:** it's the one item the refs mark *"ahead of the tooling,"* and Weeks 5 and 11 own it end-to-end.

---

# PART I — CONCEPT (weeks 1–7)

## Week 1 — Manifesto: cost is solved, governance is open ground
- **One idea:** The economics are settled; the unfinished work is governing what the cheap models *power* — agents. You deploy agents, not models.
- **Takeaway:** "Cheap intelligence is solved. Governable intelligence is still open ground."
- **CTA:** Follow for the series. Next week: why the agent, not the model, is the unit you govern.
- **Visual:** hero image. *(post drafted)*

## Week 2 — The unit you govern is the agent, not the model
- **Format:** long-form LinkedIn **Article** (~1,080 words), like Week 1 (not a short feed post).
- **One idea:** The governed unit is the *actor* (agent + tools/MCP + models + lineage), so a fleet's first primitive is a **registry of actors**, not a model catalog. Market survey (verified 2026-07): AWS Agent Registry (AgentCore, preview), Unity Catalog + Unity AI Gateway (Databricks, GA), Workato, **Microsoft Agent 365** (the cross-cloud meta-registry, sync in preview), and the **open neutral tier** (AGNTCY/OASF, official MCP Registry, A2A). Cross-cloud sync now *ships* — so the open gap isn't sync, it's **whose registry is the source of truth** (→ Week 8 builds the neutral one).
- **Takeaway:** "You don't register a model. You register an actor — its tools, its models, its lineage — and a fleet is only governable when that record spans every cloud and answers to no single vendor."
- **CTA:** Next week: why picking a cheaper model *inside* an agent is a safety decision.
- **Aligns to (decision records):** **D1** register everything (agent + MCP + model), **D2** registration ≠ discoverability; open: **O1** registry placement (the market survey *is* O1), **O3** discovery scoping, **O6** cross-cloud. Sets up Week 8's neutral sync build. See `references/registry-market-scan.md`.
- **Visual:** map — **Agent Fleet** lit · STEP 1 OF 6. *(post drafted · long-form · aligned to ADR D1/O1)*

## Week 3 — Routing a model inside an agent is a safety decision
- **One idea:** The portfolio's "cheapest model that works" rule becomes a safety decision inside an autonomous actor. Safe-on-the-teacher ≠ safe-on-the-student.
- **Takeaway:** "Model routing and agent behavior are the same governance event."
- **CTA:** Next week: distillation doesn't just make you a model maker — it makes you the manufacturer of an actor.
- **Visual:** map — **Model Portfolio + AI-LLM lane + Runtime Eval (escalation)** lit · STEP 2 OF 6. *(post drafted)*

## Week 4 — Distillation makes you the manufacturer of an actor
- **One idea:** Distill your own model → you own evals/lineage/versioning; wrap it in an agent → you also own what it's allowed to *do*. Lineage becomes a compliance artifact.
- **Takeaway:** "Cheap to run is not the same as easy to prove."
- **CTA:** Next week: why the checkpoint at the door can't hold an agent.
- **Visual:** map — **Registry (lineage)** lit · STEP 3 OF 6.

## Week 5 — Agents leave the path you drew for them
- **One idea:** An agent can call any port, write its own tools, change its own runtime. A checkpoint at the door doesn't govern that; you need runtime behavior monitoring.
- **Takeaway:** "A checkpoint at the door can't govern a thing that improvises its own exits."
- **CTA:** Next week: identity — why the agent has to carry the person, not just the prompt.
- **Visual:** map — **Runtime Eval & Monitoring** lit · STEP 4 OF 6.

## Week 6 — Run the agent where the data lives
- **One idea:** The agent — not just the model — must carry the initiating user's identity end-to-end, so it only ever acts on what that person may see.
- **Takeaway:** "The agent has to carry the person, not just the prompt."
- **CTA:** Next week: the whole map — and I start building it in the open.
- **Visual:** map — **Gateway (identity) + Data band** lit · STEP 5 OF 6.

## Week 7 — The whole map (full reveal)
- **One idea:** Assemble the six ideas into one reference architecture — and commit to building it in the open.
- **Takeaway:** "Here's the layer. I'm going to build it in the open."
- **CTA:** Over the next five weeks, I build this — one component at a time. First up: the registry.
- **Visual:** full architecture diagram, full color · THE FULL MAP (6 OF 6).

---

# PART II — BUILD & SHIP (weeks 8–12)

Each week ships a working component of the pluggable layer with real code, and annotates the corresponding layer of the map.

## Week 8 — The Registry (the "registry for all," implemented)
- **Ships:** `registry/` — every agent, tool, and model registered with lineage (teacher→student, versions, authority) and scoped discovery — *plus* the piece the market sells only as a **walled control plane**: a **bidirectional sync layer** keeping one **neutral store you own** in step with the vendor registries (AgentCore ↔ Unity Catalog ↔ Entra/Agent 365 ↔ Workato). **The demo: an agent migrates its registration across vendor registries and stays in sync — the open answer to Microsoft Agent 365.** Pays off Week 2's "registry for all."
- **Idea:** Visibility is table stakes, and cross-cloud *sync* now ships (Agent 365) — but always *into* a vendor's registry. The open ground is a neutral source of truth *you* own, on open standards (**OASF** / official **MCP Registry** / **A2A** Agent Cards), reconciled outward so no walled garden owns the fleet's list of itself.
- **Takeaway:** "You can't govern what you can't see — and you can't own the fleet if a vendor owns the registry."
- **Aligns to (decision records):** **D1, D2**; closes/informs **O1** registry placement (→ neutral/hybrid), **O6** cross-account/cross-cloud discovery. **WS1.**
- **Visual:** map — Registry annotated with module names + sync arrows to the vendor registries.

## Week 9 — The Gateway, lanes 1 & 2 (agent→tool, agent→agent)
- **Ships:** `gateway/` MCP proxy (agent→tool: policy, credential injection, audit) and A2A broker (agent→agent: discovery, authZ).
- **Idea:** Pluggable means the agent doesn't change — it routes *through* a sidecar. Mediate what an agent may touch and who it may call.
- **Takeaway:** "Pluggable means the agent doesn't change — it just routes through."
- **Visual:** map — Gateway lanes 1 & 2 annotated.

## Week 10 — The Gateway, lane 3 (agent→model) + identity
- **Ships:** AI-LLM router — model routing, failover, token metering + cost attribution; identity-propagation middleware carrying the end-user through every lane.
- **Idea:** This is where the model portfolio meets governance: which agent used which model, how much, on whose behalf. Routing + metering + identity in one lane.
- **Takeaway:** "The cheapest model that works is a cost decision. Which agent may use it, on whose behalf, is a governance decision — same lane."
- **Visual:** map — AI-LLM lane + identity thread annotated.

## Week 11 — Runtime eval, escalation & observability
- **Ships:** `eval/` confidence / out-of-distribution hooks + escalation-to-teacher policy with logged decisions; `observability/` runtime action audit + off-path behavior detection.
- **Idea:** Governance you can't buy: detect the edge, escalate, and watch what agents actually do — because they improvise.
- **Takeaway:** "The door check tells you what an agent was allowed to do. Observability tells you what it did."
- **Visual:** map — Runtime Eval & Monitoring annotated.

## Week 12 — Ship: the Agent Fleet Governance Layer (finale)
- **Ships:** the assembled open-source reference repo + a clip-on guide for an existing agent stack; invite forks and contribution.
- **Idea:** Cost was solved for you by the market. Governance, you build. Here's a starting point — fork it, break it, tell me what's missing.
- **Takeaway:** "Cost was solved for you. Governance, you build. Here's a starting point."
- **CTA:** repo link · star/fork · feedback · "what would you add?"
- **Visual:** repo/README hero card.

---

## The finale artifact — "pluggable Agent Fleet Governance layer"

A reference implementation that sits **between agents and what they consume**, without changing the agent — a proxy/sidecar built on open standards so it's framework- and provider-agnostic.

- `registry/` — agents, tools, and models registered; lineage records (teacher→student, versions, authority); discovery scoped by applicability. *(Week 8)*
- `gateway/` — three lanes: **MCP proxy** (agent→tool: policy, credential injection, audit), **A2A broker** (agent→agent: discovery, authZ), **AI-LLM router** (agent→model: routing, failover, token metering + cost attribution). Identity-propagation middleware carries the end-user through every lane. *(Weeks 9–10)*
- `eval/` — confidence / out-of-distribution hooks and an escalation-to-teacher policy with logged decisions. *(Week 11)*
- `observability/` — runtime action audit and off-path behavior detection. *(Week 11)*

Design stance: open standards (MCP, A2A), provider-agnostic, sidecar deploy, reference-quality (clarity over completeness).

**Open decision — lock before Week 7:** implementation stack. Python (broadest reach in the agent/MCP ecosystem, safest default) vs. TypeScript (sits closer to the app/gateway tier). Recommendation pending your call.
