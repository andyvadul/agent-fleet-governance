# Reviewer feedback — governance-completeness audit (second pass)

**Date:** 2026-07-30
**Reviewer:** Claude (Fable 5), full-series read *(session began on Opus 5; the analysis and this write-up were produced on Fable 5)*
**Scope:** All 13 drafts (Parts 1–7 incl. 6a/6b, Parts 8–12), `series-plan.md` (incl. the 2026-07-30 completeness pass), `source-article.md`, `ROADMAP.md`, the ADR/PAT references, and the market scans.
**Constraint honored:** Parts 1–3 are already published. No recommendation below targets a posted part; anything that would naturally have landed in Parts 1–3 is reassigned to an unpublished part (see Gap 4 and Gap 5 — originally pointed at Parts 2/3, now moved to Part 9 and friends).

---

## How I got to this feedback (method + thinking)

1. **Built an independent checklist first.** Before re-reading the drafts, I enumerated the full domain of agentic governance from first principles — pre-deployment assurance, runtime control, identity/delegation, data lifecycle, adversarial surface, economics, organizational/legal accountability, multi-agent systemics, and enforcement mechanics — so the audit wouldn't be anchored on what the series already says.
2. **Marked off what the series covers.** The five boxes (Registry, Gateway, Runtime Eval, Observability, Costing & Policies) plus the 2026-07-30 completeness pass already cover: the adversary (injection, confused deputy, lethal trifecta, MCP supply chain), human control (approval gate + kill switch), risk tiering, named ownership, lifecycle state, incident response, memory/data surfaces, compliance/assurance evidence, allow-and-observe culture, value-not-just-cost, containment, and govern-the-governor. **None of those are re-raised here.**
3. **Interrogated the residue.** What survived the checklist fell into three clusters:
   - **Aggregation gaps** — every control in the series is per-agent, but the failure modes of a *fleet* are emergent (chains, cascades, composition). The series title promises fleet governance; the controls govern individuals.
   - **Honesty gaps** — places where the series' own design choices create tensions it doesn't yet acknowledge (a pluggable sidecar is a skippable sidecar; mint-then-step-aside vs. the audit and the kill switch; "evaluate in production" vs. having no gate *to* production).
   - **Boundary gaps** — things that cross the edge of the governed estate (external agents calling in, SaaS agents you can't wrap, artifacts agents leave behind, agents with no human behind them, authority that never shrinks).
4. **Stress-tested each candidate gap against the drafts** to confirm it isn't already handled in an *Adds:* line or a build part, and asked "what would a skeptical enterprise architect put in the comments of this post?" The eight that survived are below, ranked by how load-bearing they are for the series' credibility.

---

## The eight gaps

### Gap 1 — The fleet is never governed *as a fleet* ⭐ priority

**Finding.** Every control is per-agent: per-agent risk tier, audit, cost, kill switch. The only fleet-level control is "halt everything." Missing:

- **Risk composition.** Two low-tier agents chained together can constitute a high-tier capability (one reads patient data, one sends email — individually tier-2, together the lethal trifecta). The risk tier lives on the agent; nothing tiers the *chain*.
- **Cascades and amplification.** A's slightly-wrong output becomes B's trusted input becomes C's action. 6b mentions "a reply from another agent that has already been turned," but there is no error-propagation story: no circuit breakers between agents, no delegation-depth limits, no cross-agent loop detection (Part 5 catches one agent looping, not two agents ping-ponging).
- **Fleet-level anomalies.** Off-path detection is per-run. Twenty agents each doing one innocuous thing never trips any single agent's detector.

**Why it matters.** The series is titled Agent **Fleet** Governance; this is the one word of the title the current controls don't fulfill.

**Recommendation → Part 7 (concept), Parts 9 + 11 (build).**
- **Part 7:** add a short section (or extend "What a complete picture also carries"): the fleet, not the agent, is the final unit of risk — chain-level tiering, and why per-agent controls don't sum to fleet safety.
- **Part 9:** the A2A broker is where chains form — add delegation-depth limits and per-chain policy (the broker can see the whole chain; nothing else can).
- **Part 11:** off-path detection gets a fleet-level view — cross-agent loop detection, cascade tracing through the action audit (the audit already ties every action to actor + person; correlate on the person/task to see the chain).

---

### Gap 2 — Nothing makes the sidecar mandatory ⭐ priority

**Finding.** "Pluggable — the agent doesn't change" is also "optional — the agent can skip it." 6a *notices* bypass (off-path detection); nothing *prevents* it. The answer is latent in the series' own design and never stated: **the gateway is the only holder of provider keys and tool credentials; tools accept only gateway-minted grants; network egress denies direct paths.** Enforcement by credential design, not by cooperation.

Two internal tensions make this urgent:
- **Mint-then-step-aside vs. the action audit.** Part 9 has the gateway mint a grant and get off the hot path — so the direct agent↔tool traffic after minting is exactly what the gateway doesn't see. Who writes those audit records? (The MCP server? A tap? The drafts don't say.)
- **Mint-then-step-aside vs. the kill switch.** Once a grant is minted, the kill switch can't recall it — kill-switch latency is bounded by token TTL. A real, honest design trade currently unacknowledged.

**Why it matters.** "What makes the agent route through?" is the first question a skeptical architect asks under Part 9. Right now no draft answers it.

**Recommendation → Part 9 (one honest section), echo in Part 11.**
- **Part 9:** add a section — working title *"What makes it route through"* — covering keys-only-in-the-gateway, tools honoring only minted grants, egress policy as the backstop; plus one paragraph owning both step-aside trades (audit coverage of direct traffic; kill-switch latency = grant TTL, so TTL becomes a risk-tiered policy knob).
- **Part 11:** the kill switch section states its latency bound and how observability covers the post-mint window.

---

### Gap 3 — There is no gate *before* production

**Finding.** "Evaluate in production, not at launch" is the series' best line and a slight overcorrection. Part 8's lifecycle has a `promote` state but no promotion *criteria*. Missing: golden-task regression suites (agent evals as CI), sandbox/dry-run against replayed traffic, red-team before a risk tier is granted — and the piece that closes the series' own loop: **6a's postmortems becoming regression tests.** Related: the action audit should support **deterministic replay** (inputs, tool results, model versions) — the difference between a postmortem and a guess.

**Recommendation → Part 8 (lifecycle gate), Part 11 (replay + postmortem→regression), optional one-line caveat wherever Part 5's line is next quoted.**
- **Part 8:** `promote` is a *gated* transition — name the evidence it requires (regression pass, red-team at tier, owner sign-off), read from the risk tier.
- **Part 11:** action audit is replayable by design; the IR loop's postmortem step emits a regression case ("the same path closes behind us" becomes literal).
- Do **not** retro-caveat Part 5's takeaway line in old copy; add the nuance in Part 11's framing ("evaluate in production *and* gate the door with what production taught you").

---

### Gap 4 — Agents you don't run *(originally pointed at Parts 2/3 — moved; those are published)*

**Finding.** The A2A broker governs *your* agents calling out. Nothing governs an **external agent calling in** — a partner's procurement agent, a vendor's support agent. Agent Cards are self-asserted; nothing verifies a counterpart's claims. Cross-org federation, inbound authZ, and accountability for an agent whose owner isn't in your directory are absent — and this is exactly where the series' differentiator ("carry the person across A2A") meets its hardest case: the cross-*org* hop.

**Recommendation → Part 9 (build), teaser in Part 7.**
- **Part 9:** the A2A broker gets an inbound side — verify the caller's Agent Card against its origin registry, map the external identity to a scoped local guest authority, name the accountable counterparty. Even a stub with an honest "this is open ground" paragraph is stronger than silence.
- **Part 7:** one sentence in the reveal acknowledging the estate boundary — the map governs the agents we run; the ones that call *in* are part of the open ground.

---

### Gap 5 — The fleet you can't wrap *(originally pointed at Part 2 — moved; Part 2 is published)*

**Finding.** SaaS-embedded agents (Agentforce, Copilots, vendor tools with agents inside) will never route through the sidecar and often can't even be observed. Buy-side governance — contractual controls, vendor attestation, network-level shadow-agent discovery — is absent. Part 2 named these vendors as registry competitors, never as *unwrappable governed subjects*.

**Recommendation → Part 6a (concept home), Part 8 (registry treatment).**
- **Part 6a's** allow-and-observe stance is the natural concept home if it gets an *Adds:* line before publishing (slot 2026-08-19): shadow-agent *discovery* is the observe half applied to agents that never opted in — network-level detection of LLM/agent traffic that never touched the gateway.
- **Part 8:** the registry records unwrappable agents too — registered with `governance: contractual` (vendor attestation, contract clause, no runtime mediation) so the fleet list is complete even where the sidecar can't reach. An honest limitation paragraph, not a solved claim.

---

### Gap 6 — Authority only ever grows

**Finding.** Classic IGA discipline, missing here: agents accumulate permissions and never lose them. The registry records standing authority; nothing *reviews* it. No owner recertification cycles ("does your agent still need write access to the payment rail?"), no unused-scope revocation, no authority decay.

**Recommendation → Part 8.** Add recertification to the governance attributes section: the named owner periodically re-attests the agent's toolset and scopes; the gateway's audit feeds it (scopes never exercised since last cycle are flagged for revocation — the data already exists in the action audit). Cheap to add; lands hard with the enterprise-identity crowd.

---

### Gap 7 — The agent with no person behind it

**Finding.** The identity thread — the series' central claim — assumes an initiating human. Scheduled, event-triggered, and fleet-maintenance agents have no person in the chain, and Part 10's "what the person may see bounds what the agent returns" has no answer for them. Whose scope bounds the 2 a.m. batch agent?

**Recommendation → Part 10.** One section: the unattended run carries a **service identity bounded by the accountable owner's authority, deliberately attenuated** — never an unscoped system identity — and the audit names the owner where it would name the person. This is a completion of the OBO story, not a new lane.

---

### Gap 8 — Delegation without attenuation

**Finding.** OBO carries the person across hops, but the drafts never say whether agent B receives the person's *full* authority or a task-scoped subset. If authority doesn't shrink monotonically down the chain, a hijacked third-hop agent holds the user's entire scope — partially defeating 6b's trifecta-breaking.

**Recommendation → Part 10 (sharpen the OBO section), tie back to 6b.** "Carry the person, **attenuate the power**": each hop's token is the person's identity ∩ the task's needs, so scope only ever narrows. One paragraph plus one line in the code-walkthrough placeholder. Also strengthens Gap 1 (chain risk) — attenuation is the per-hop control that makes deep chains tolerable.

---

## Smaller items (a sentence each, opportunistic placement)

| Item | Note | Suggested home |
|---|---|---|
| Disclosure / consent | Does the person know the agent acted for them? Does the counterparty know it's an agent? (EU AI Act transparency — Part 4 already cites the Act.) | Part 10 (identity thread) or Part 12 (assurance artifacts) |
| Deletion propagation | Data-subject erasure vs. agent memory, vector stores, and students distilled on that data. Lineage says *which*; nothing says *then what*. | Part 8 (data-surfaces attribute) or Part 11 (memory checks) |
| Teacher deprecation | The provider retires the teacher the student escalates to; escalation continuity is a lineage-adjacent failure. | Part 11 (escalation policy) |
| Legal liability for agent transactions | Emerging (agent "signatures," UETA-style questions); flag as open ground, don't solve. | Part 12 (what's missing / invite) |

---

## Consolidated fix map (gap → home part)

All homes are **unpublished** parts. Parts 1–3 are posted and receive nothing.

| # | Gap | Concept home | Build home |
|---|---|---|---|
| 1 | Fleet-level risk (chain tiering, cascades, circuit breakers, depth limits) | **7** | **9**, **11** |
| 2 | Enforcement (keys-only-in-gateway, egress, step-aside audit + kill-switch TTL) | — | **9** (+ echo in **11**) |
| 3 | Pre-production gate (promotion criteria, replay, postmortem→regression) | — | **8**, **11** |
| 4 | External / federated agents, inbound A2A, card verification | **7** (one line) | **9** |
| 5 | Unwrappable / SaaS agents + shadow discovery | **6a** *(add before 08-19 slot)* | **8** |
| 6 | Recertification / authority decay | — | **8** |
| 7 | Unattended agents (no initiating person) | — | **10** |
| 8 | Delegation attenuation | — | **10** (ties to 6b) |

**Priority if only two get folded in:** Gap 1 (it's the series title, currently unfulfilled) and Gap 2 (the first skeptical question under Part 9, currently unanswered).

**Sequencing note:** Gap 5's concept half is the only time-sensitive item — Part 6a publishes 2026-08-19; its *Adds:* line must land before that. Everything else targets Parts 7–12, all still in draft.

**Suggested next step:** fold accepted items into `series-plan.md` the same way the 2026-07-30 pass did — extend the gap→home table and add *Adds:* lines to the affected parts.
