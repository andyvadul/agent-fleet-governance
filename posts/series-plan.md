# Series plan — "Open Ground" (a 12-part LinkedIn run)

**Author:** Andy Vadul — Principal Enterprise Architect, Applied AI & Agentic Architecture
**Series name (working):** *Open Ground* · topical tag **#GovernableIntelligence**
**Cadence:** one Part per week, same day/time (consistency > volume). Labels are **Part n**, never Week n — a slipped part never desyncs the series from the calendar.
**Arc:** concept (Parts 1–7, with Part 6 split into **6a** drift + **6b** adversary) → reveal the map (Part 7) → build & ship the code, one component per part (Parts 8–12). *The split makes the run 13 posts under the 12-part arc.*
**Positioning goal:** move from "thinks clearly about AI governance" → "architected it" → "shipped the reference implementation." Aimed at the a peer institution Principal Enterprise Architect (Applied AI & Agentic) profile and broad industry credibility.

**Why 12, not 9:** the three extra parts all go to the *build*, never the concepts. The concept parts are one-idea-tight already; splitting them thins them. But the code is what moves you from "thinker" to "builder" — and code walkthroughs are the highest-reach, most-shared posts. Giving the repo five parts (one component each) instead of two is the whole differentiation. Cost: a 12-part unbroken commitment — mitigated by drafting all seven concept parts ahead now.

## The visual mechanic — a map that fills in

One master architecture diagram, revealed one piece at a time. Two layers: a **governance layer** (Registry · Gateway · Runtime Eval · Observability · Costing & Policies) and the **resource layer** it governs (Agents — drawn as a card-deck to read as a *fleet* — MCP Servers, Models/LLMs). Each **Part** lights up one box and fills in its detail; boxes not yet lit sit greyed as **silent** dashed placeholders — their names show, but not when they activate, so each reveal stays a surprise (the fill-in order is the payoff, never pre-announced on the image). Parts 8–12 add code-module links under the already-lit boxes; Part 7 is the full reveal. A stepper caption **"PART n OF 12"** runs top-right — deliberately *Part*, not *Week*, so a slipped part never desyncs the labels from the calendar. One design system, twelve consistent-but-distinct frames.

**Assets (current authority):** `architecture.svg`/`.png` is the columnar **full-reveal master** (all boxes lit — the Part 7 state); `architecture-part02.*` is the Part 2 frame; `heropart2*.*` are the hero + mobile portrait. The old horizontal master and the `mkstep.js` dim-mask pipeline are retired for the concept frames.

## Diagram fill-in schedule (the Part sequence)

Authoritative order each box lights up and later gets code detail. A governance box and a resource column are paired per Part.

| Part | Lights up (concept) | Adds code detail (build) |
|---|---|---|
| 2 | Registry + Agents | — |
| 3 | Gateway + MCP Servers | — |
| 4 | Models / LLMs (agent→model lane) | — |
| 5 | Runtime Eval | — |
| 6a | Observability — drift | — |
| 6b | Observability + Gateway — adversarial content | — |
| 7 | **Costing & Policies** *(new box)* + full reveal | — |
| 8 | — | Registry + Agents |
| 9 | — | Gateway + MCP Servers |
| 10 | — | Models / LLMs + Costing & Policies |
| 11 | — | Runtime Eval + Observability |
| 12 | — | Recap — all pieces, with links back to each area |

**New since the original plan:** a fifth governance box, **Costing & Policies** (metering · cost · policy), lit in Part 7; its build detail folds into Part 10 (model metering / cost attribution).

**Per-part image format (LinkedIn serves one image, scaled to every device — no mobile/desktop switch).** Each Part ships a single **portrait 4:5** image as the one uploaded/feed image: big headline + a simplified, legible version of that Part's fill-in state (see `heropart2-mobile.*` for Part 2). It reads on a phone *and* displays fine on desktop. The dense landscape map (`architecture-part02.*`, etc.) is **not** the feed image — it's a secondary in-Article figure (readers tap to zoom). **Part 12 is a PDF / document carousel:** swipe through the whole map one Part at a time, with links back to each area — the recap finale, and the one format where the detailed map lands legibly on mobile.

**The component/box order is authoritative, and the concept posts are re-topiced to follow the box that lights up** (essay and reveal always tell the same story). Relocations from the original arc: the old "routing is a safety decision" (was Part 3) and "distillation/lineage" (was Part 4) merge into **Part 4**; identity/data (was Part 6) folds into **Part 3** (the gateway carries the person); "leave the path" (was Part 5) becomes **Part 6**. Full per-Part detail below.

---

## Alignment to the decision records — the series *is* the open ground

Every part maps to the internal decision records in [`references/`](references/) (PAT-20260616, ADR-20260618): the **agreed decisions (D1–D11)** the fleet can build on, the **open decisions (O1–O15)** still unresolved, and the **PoC workstreams (WS1–WS6)**. The intent is that **writing a part and doing the underlying architecture work are one effort**: a concept post makes the public case for an agreed decision; a build part ships a reference answer that closes or informs an open item and its workstream.

| Part | Post | Argues for (D) | Maps to open (O) | Build (WS) |
|---|---|---|---|---|
| 1 | Cost solved; governance is *integration*, not build | D7 | O9 + cross-cloud portability | — |
| 2 | Agent is the unit — registry-for-all concept + market (walled gardens) | D1, D2 | O1, O3, O6 | → WS1 |
| 3 | The gateway — how agents reach tools & each other, carrying identity | D3, D4, D5, D10 | O8, O11 | → WS2, WS4 |
| 4 | Routing a model inside an agent is a safety decision (+ lineage) | D1, D5 | O1, eval/escalation gap | → WS1, WS3 |
| 5 | Confidence / OOD → escalate to the teacher | D5, D8 | eval/escalation gap, O9 | → WS6, WS3 |
| 6a | Agents drift off the path — off-path detection + allow-and-observe | D8 | **O9** (flagship), O10 | → WS6 |
| 6b | Agents get pushed off the path — prompt injection / adversarial content | D8 | O9, O10; **adversarial (new gap, no ADR anchor yet)** | → WS6 |
| 7 | Cost, policy & the whole map (reveal) | D1–D11 assembled | O4; O1–O15 = the open ground | — |
| 8 | The Registry — migrate + sync across vendor registries | D1, D2 | O1, O6 | WS1 |
| 9 | Gateway lanes 1 & 2 (agent→tool MCP, agent→agent A2A) | D3, D5, D10 | O11 | WS2, WS4 |
| 10 | Gateway lane 3 (agent→model) + identity + metering/cost | D4, D5, D6 | O4, O8 | WS3 |
| 11 | Runtime eval, escalation & observability | D8 | **O9**, O10 | WS6 |
| 12 | Ship the assembled layer | D1–D11 realized | O14 (adoption) | WS1–WS6 |

**O9 — governing non-MCP / dynamic agent behaviour — is the spine of the "open ground" claim:** it's the one item the refs mark *"ahead of the tooling,"* and Parts 6a/6b and 11 own it end-to-end.

## Governance-completeness pass (2026-07-30)

The arc was audited against the full picture of agentic governance. The series is strong on the **operational control plane** (register · mediate · evaluate · watch · meter) but originally under-weighted three cross-cutting dimensions: **the adversary, the human, and the organization.** These gaps are now folded into the parts below, each marked **Adds:**, and **Part 6 is split into 6a (drift) + 6b (adversary).** Gap → home:

| Gap | Lands in |
|---|---|
| Adversarial / prompt injection, tool poisoning, exfiltration (lethal trifecta) | **6b** (concept), **9** + **11** (build) |
| Human-in-the-loop approval + **kill switch** | **5** (concept), **9** + **11** (build) |
| Risk tiering (proportionate controls) | **7** (concept), **8** (build attribute) |
| Lifecycle & change governance + incident response | **6a** (IR loop), **8** (lifecycle state), **11** (IR tooling) |
| Agent memory & data governance | **8** (register the surfaces), **10** (data scoping), **11** (poisoning detection) |
| Accountability & named owner | **7** (concept), **8** (registered attribute) |
| Compliance / assurance framework mapping | **4** (concept), **12** (emit evidence) |
| Operating model + culture (allow-and-observe vs lockdown) | **6a** (concept), **7** (operating model) |
| Value, not just cost · governing the governor · containment | **7**/**10** (value), **12** (govern the governor), **6a**/**11** (contain) |

**Two are load-bearing enough to be surfaced explicitly:** the adversary (now **6b**) and human control (kill switch/approval — folded into **5**, **9**, **11**). Human control is prominent enough to earn visible presence on the Part 7 map, sitting across the Gateway and Runtime Eval boxes.

## analyst cross-check (2026-08-06)

The arc was checked against analyst's agentic references (multi-agent outer/inner architecture, MCP server practices, and the APIM reference architectures — synthesis in `docs/gartner/README.md`, a **local, untracked folder of private notes**). Verdict: a strong mirror. Their three AI gateways are the three lanes; their explicit data-plane/control-plane split is Parts 4/10's spine; their registries, evals, guardrails, and FinOps map onto the five governance boxes. Their own MCP reference flow even drops the person at the last hop (the back-end call runs on the MCP server's identity) — confirming the series' flagship seam. Uniquely ours and absent there: routing-as-safety, escalation-to-teacher, allow-and-observe, vendor-neutral ownership. Gaps folded in below, each marked **Adds (2026-08-06, analyst cross-check)**:

| Gap | Lands in |
|---|---|
| Guardrails as a named runtime layer (input/behavior/**output** filtering) | **11** |
| Tool-execution sandbox as an enforcement/containment point | **6a** (concept), **11** (build) |
| PDP/PEP vocabulary — map the lanes onto standard IAM terms | **9** (extends **10**'s planes spine) |
| Inbound door — the A2A broker is bidirectional | **9** |
| Multi-agent transaction management — explicit out-of-scope note | **7** |
| Shadow agents / shadow MCP servers + the federation argument | **8** |

---

# PART I — CONCEPT (Parts 1–7)

## Part 1 — Manifesto: cost is solved, governance is open ground
- **One idea:** The economics are settled; the unfinished work is governing what the cheap models *power* — agents. You deploy agents, not models.
- **Takeaway:** "Cheap intelligence is solved. Governable intelligence is still open ground."
- **CTA:** Follow for the series. Next part: why the agent, not the model, is the unit you govern.
- **Visual:** hero image. *(posted 2026-07-19)*

## Part 2 — The unit you govern is the agent, not the model
- **Format:** long-form LinkedIn **Article** (~1,100 words), like Part 1 (not a short feed post).
- **One idea:** The governed unit is the *actor* (agent + tools/MCP + models + lineage), so a fleet's first primitive is a **registry of actors**, not a model catalog. Market survey (verified 2026-07): AWS Agent Registry (AgentCore, preview), Unity Catalog + Unity AI Gateway (Databricks, GA), Workato, **Microsoft Agent 365** (the cross-cloud meta-registry, sync in preview), and the **open neutral tier** (AGNTCY/OASF, official MCP Registry, A2A). Cross-cloud sync now *ships* — so the open gap isn't sync, it's **whose registry is the source of truth** (→ Part 8 builds the neutral one).
- **Takeaway:** "We don't register a model. We register an actor — its tools, its models, its lineage — and a fleet is only governable when that record spans every cloud and answers to no single vendor."
- **CTA:** Next part: the gateway — how an agent reaches its tools and other agents, carrying the person the whole way.
- **Aligns to (decision records):** **D1** register everything (agent + MCP + model), **D2** registration ≠ discoverability; open: **O1** registry placement (the market survey *is* O1), **O3** discovery scoping, **O6** cross-cloud. Sets up Part 8's neutral sync build. See `references/registry-market-scan.md`.
- **Visual:** map — **Registry + Agents** lit · PART 2 OF 12. *(post drafted · long-form · aligned to ADR D1/O1)*

## Part 3 — The gateway: how agents reach tools and each other
- **One idea:** An agent doesn't just call a model; it reaches **tools (MCP)** and **other agents (A2A)**. Mediate those paths through one **gateway** that injects credentials, enforces policy, audits every call, and carries the **initiating user's identity end-to-end** — so the agent only ever acts on what that person may see. Pluggable: the agent doesn't change, it routes *through*.
- **Takeaway:** "The agent has to carry the person, not just the prompt — through every tool it touches."
- **CTA:** Next part: why routing a cheaper model *inside* that agent isn't a cost decision at all — it's a safety decision.
- **Aligns to (decision records):** **D3, D4** (identity end-to-end / run where the data lives), **D5**, **D10** (A2A provisional); open **O8** (identity), **O11** (A2A). → **WS2, WS4.**
- **Visual:** map — **Gateway + MCP Servers** lit · PART 3 OF 12.

## Part 4 — Routing a cheaper model inside an agent is a safety decision
- **One idea:** The portfolio's "cheapest model that works" rule becomes a **safety decision** inside an autonomous actor — safe-on-the-teacher ≠ safe-on-the-student. And if you distilled that model yourself, you own its evals, lineage, and versioning: **provenance is a compliance artifact**.
- **Takeaway:** "Model routing and agent behavior are the same governance event — and cheap to run is not the same as easy to prove."
- **CTA:** Next part: a cheap student model is fine until it hits the edge of its competence — how do you catch that in production?
- **Aligns to (decision records):** **D5** (routing), **D1** (lineage); open **O1**, the eval/escalation gap. → **WS1, WS3.**
- **Adds:** *Compliance mapping.* Provenance isn't just a log — map it to the frameworks an auditor uses (NIST AI RMF, EU AI Act, ISO 42001) so lineage becomes **assurance evidence**, not just an audit trail. (Also: define distillation / teacher→student in plain terms before leaning on it — the the reviewer-review note.)
- **Adds (2026-08-06):** the *control/data-plane beat* — one short paragraph after the escalation bullets: escalation **policy** is control plane (the gateway sets it at the door, off the hot path); the escalation **act** is data plane (hot path, at the agent's side, reporting back). Pre-empts the "didn't Part 3 say the gateway stays off the hot path?" objection. Vocabulary only here — the full treatment is Part 10's spine.
- **Visual:** map — **Models / LLMs** lit · PART 4 OF 12.

## Part 5 — Confidence, out-of-distribution, and escalation to the teacher
- **One idea:** A cheap student model works until it reaches the edge of its competence. Detect that edge **in production** — confidence / out-of-distribution checks — and **escalate to the teacher**, logging the decision. You evaluate in production, not at launch.
- **Takeaway:** "Evaluate in production, not at launch — and know when to hand back to the teacher."
- **CTA:** Next part: detection is only half of it — you also have to watch what the agent actually *did*.
- **Aligns to (decision records):** **D5, D8**; open the eval/escalation gap, **O9**. → **WS6, WS3.**
- **Adds:** *Escalate to a human, and a stop button.* Escalation isn't only model→teacher: high-consequence steps escalate to a **human** (human-in-the-loop approval), and the fleet needs a **kill switch** to halt a runaway agent or the whole fleet. Detection and escalation are incomplete without a human control and an off-switch.
- **Visual:** map — **Runtime Eval** lit · PART 5 OF 12.

## Part 6a — Agents drift off the path you drew for them
- **One idea:** An agent improvises: it can call any port, write its own tool, change its own runtime mid-task. A checkpoint at the door authorizes what it *may* do; it cannot govern what it invents. So we watch what it actually *did* — **runtime action audit and off-path detection** — and we choose **allow-and-observe over lock-it-down**, because a fleet we lock down never enters the registry in the first place. Detection is only half of it: we also have to **contain** what we catch, not just log it.
- **Takeaway:** "The door check tells us what an agent was allowed to do. Observability tells us what it did — and whether to allow it or contain it."
- **CTA:** Next part: agents don't only wander off the path. Sometimes they get *pushed* — what happens when the content an agent reads is an attack?
- **Aligns to (decision records):** **D8**; open **O9** (flagship — governing non-MCP / dynamic behaviour), **O10**. → **WS6.**
- **Adds:** the **allow-and-observe vs lockdown** stance (matched to enterprise culture — the the reviewer theme); **containment**, not just detection; and the **incident-response loop** the observability data feeds: watch → investigate → contain → postmortem.
- **Adds (2026-08-06, analyst cross-check):** the **tool-execution sandbox** as a containment point — an agent-written tool has to run *somewhere*, and that somewhere is an enforcement point: contain the tool it invented, not just log it. Concept here; the sandbox hook ships in **Part 11**.
- **Visual:** map — **Observability** lit · PART 6a OF 12.

## Part 6b — Agents get pushed off the path: the adversary
- **One idea:** An agent reads untrusted content — a tool result, a retrieved document, another agent's A2A message — and that content carries instructions that hijack it. It then acts with its *legitimate* credentials. **Prompt injection is the cause; the confused deputy is the symptom.** The defense: treat every tool output and agent message as **content, not commands**; guard the **lethal trifecta** (private data + untrusted input + an outbound channel); and verify the **MCP / tool supply chain**. This is the adversarial surface the door-and-observe model doesn't cover on its own — and the most-discussed agent risk in the field.
- **Takeaway:** "The gateway governs what an agent is allowed to do. It can't stop an agent from being talked into misusing that permission — unless we treat what it reads as untrusted."
- **CTA:** Next part: the whole map — cost, policy, and ownership — and we start building it in the open.
- **Aligns to (decision records):** **D8**; open **O9**, **O10**; **adversarial / injection defense is a new gap with no ADR anchor yet** — a hole the reference must close. → **WS6.**
- **Visual:** map — **Observability + Gateway** emphasis (the untrusted-content boundary) · PART 6b OF 12.

## Part 7 — Cost, policy, and the whole map (full reveal)
- **One idea:** The last governance seam is **cost and policy** — token metering, cost attribution per agent, policy enforcement — and with it the map is complete. Assemble the six ideas into one reference architecture and commit to building it in the open.
- **Takeaway:** "Here's the layer — registered, mediated, evaluated, watched, and metered. I'm going to build it in the open."
- **CTA:** Over the next five parts, I build this — one component at a time. First up: the registry.
- **Aligns to (decision records):** **D6**, **O4**; **D1–D11** assembled, **O1–O15** = the open ground.
- **Adds:** *the governance-completeness layer, revealed with the map* — **risk tiering** (proportionate controls: an agent that drafts summaries vs one that moves money), **accountability** (a named human owner per agent), the **operating model + culture** stance (allow-and-observe vs lockdown, matched to the enterprise), and **value, not just cost** (meter the value an agent returns, not only its spend). On the map, **human control** (approval + kill switch) earns visible presence across the Gateway and Runtime Eval boxes.
- **Adds (2026-08-06, analyst cross-check):** an explicit **out-of-scope** line — multi-agent coordination internals (cross-agent transaction management, rollback/compensation when a chain partially fails) are inner-architecture, not the sidecar layer's job; name the omission so it reads as a choice. And the reveal's sharpest foil: *the plumbing mirrors API management — the mainstream view is right about that. The governance doesn't, because this consumer improvises (6a), gets attacked through what it reads (6b), and acts on a person's behalf (3).*
- **Visual:** full architecture diagram, full color · THE FULL MAP.

---

# PART II — BUILD & SHIP (Parts 8–12)

Each part ships a working component of the pluggable layer with real code, and annotates the corresponding box of the map with links back to it.

## Part 8 — The Registry (the "registry for all," implemented)
- **Ships:** `registry/` — every agent, tool, and model registered with lineage (teacher→student, versions, authority) and scoped discovery — *plus* the piece the market sells only as a **walled control plane**: a **bidirectional sync layer** keeping one **neutral store you own** in step with the vendor registries (AgentCore ↔ Unity Catalog ↔ Entra/Agent 365 ↔ Workato). **The demo: an agent migrates its registration across vendor registries and stays in sync — the open answer to Microsoft Agent 365.** Pays off Part 2's "registry for all."
- **Idea:** Visibility is table stakes, and cross-cloud *sync* now ships (Agent 365) — but always *into* a vendor's registry. The open ground is a neutral source of truth *you* own, on open standards (**OASF** / official **MCP Registry** / **A2A** Agent Cards), reconciled outward so no walled garden owns the fleet's list of itself.
- **Takeaway:** "You can't govern what you can't see — and you can't own the fleet if a vendor owns the registry."
- **Aligns to (decision records):** **D1, D2**; closes/informs **O1** registry placement (→ neutral/hybrid), **O6** cross-account/cross-cloud discovery. **WS1.**
- **Adds:** the registry carries the **governance attributes** everything else reads: a **risk tier**, a **named accountable owner**, **lifecycle state** (promote → version → deprecate → decommission → rollback), and the **memory / data surfaces** an agent touches. Register once; policy reads them everywhere.
- **Adds (2026-08-06, analyst cross-check):** borrow the vocabulary the audience already fears — **shadow agents / shadow MCP servers** (the unregistered actor is the agentic "shadow API"); and the **federation argument**: one neutral control plane over many distributed gateways is the pattern API management already proved for hybrid/multicloud — the registry is that control plane's record.
- **Adds (2026-08-09, build-spec alignment):** the **three contracts** ship with M1 and the essay owns them (registry record / grant / audit event — modules are adapters, no module imports another); the **standing-authority ceiling** joins the governance attributes (grants = request ∩ authority); **registered at birth, enforced by environment** (credentials as the forcing function, shadow-agent reconciliation, the CI gate; lifecycle = maturity, `deployments` map = location, enforcement posture = per-environment policy); demo = the cast + **ungoverned baseline** (direct calls logged as no-grant access).
- **Visual:** map — Registry + Agents annotated with module names + sync arrows to the vendor registries.

## Part 9 — The Gateway, lanes 1 & 2 (agent→tool, agent→agent)
- **Ships:** `gateway/` MCP proxy (agent→tool: policy, credential injection, audit) and A2A broker (agent→agent: discovery, authZ).
- **Idea:** Pluggable means the agent doesn't change — it routes *through* a sidecar. Mediate what an agent may touch and who it may call.
- **Takeaway:** "Pluggable means the agent doesn't change — it just routes through."
- **Adds:** at the tool and A2A boundary, treat inbound content as **untrusted** (injection defense, MCP-server verification / trust) and expose a **human-approval gate** as a policy option — a call can require a person before it lands. This is where **6b**'s defenses and **Part 5**'s approval control get built.
- **Adds (2026-08-06):** the **network fence** — governed MCP servers admit traffic only from the governed path (network policy: mesh/mTLS identity, security groups, private endpoints), making the gateway *mandatory rather than advisory* and the inline proxy non-bypassable for servers that can't validate grants themselves. Explicitly scoped: the fence guards the governed systems of record only; what an agent invents stays allow-and-observe (**6a**). Deployment half documented in `src/gateway/mcp/README.md`.
- **Adds (2026-08-06, analyst cross-check):** adopt the standard IAM terms — the gateway is the **PDP** (policy decision point), the local checkpoint the **PEP** (enforcement point) — so architects can map the lanes onto the reference frames they already use (extends Part 10's control/data-plane spine). And make the A2A broker explicitly **bidirectional**: it governs external agents calling *into* the fleet, not just our agents calling out.
- **Adds (2026-08-09, build-spec alignment):** **thin reference lanes** (decided): build small readable proxies; agentgateway is the documented production mapping, not the embedded base. The **door mints grants** (PDP), lanes validate locally (PEPs) — grant = person + agent + scopes ∩ authority + budget + expiry, Ed25519-signed; **delegation re-mints at the door** (broker never edits the signed chain); demo gains the **governed deny** (hr-tool stripped at mint, refused at the proxy); the **IdP tie-in** — the door's mint is a token exchange from the enterprise OIDC provider (Ping/Okta/Entra; demo: mock issuer via `aifg demo login`); the IdP is consulted once at the door and PEPs never see it.
- **Visual:** map — Gateway + MCP Servers annotated (MCP & A2A lanes).

## Part 10 — The Gateway, lane 3 (agent→model) + identity + costing
- **Ships:** AI-LLM router — model routing, failover, token metering + cost attribution; identity-propagation middleware carrying the end-user through every lane. This is where **Costing & Policies** lands: metering, per-agent cost attribution, and policy enforcement.
- **Idea:** This is where the model portfolio meets governance: which agent used which model, how much, on whose behalf. Routing + metering + identity + policy in one lane.
- **Takeaway:** "The cheapest model that works is a cost decision. Which agent may use it, on whose behalf, is a governance decision — same lane."
- **Adds:** meter **value, not just cost** per agent; and enforce **data scoping** through the identity thread (what the person may see bounds what the agent returns) — data governance riding the lane that already carries identity.
- **Spine (added 2026-08-06, reframed 2026-08-08):** the **control-plane / data-plane split** — both planes belong to the gateway; it is a two-plane system. Its *control plane* is the door Part 3 drew: routing policy (allowed tiers, who may escalate, on whose behalf, within what budget), authn/authz, token minting — consulted when policy is set and when a grant is minted, off the hot path. Its *data plane* is the router at the agent's side: per-request model choice, failover, and the escalation call to the teacher — in the hot path, enforcing control-plane policy locally and streaming decisions + token counts back up; still the gateway, just its distributed half. This is how lane 3 keeps Part 3's off-the-hot-path promise without a per-token proxy tax, and it frames the market read (agentgateway et al. ship the data plane; the open ground is the control plane + the identity thread). Part 4 seeds the vocabulary in one beat; Part 10 is the full treatment.
- **Adds (2026-08-09, build-spec alignment):** the **LiteLLM ops-split contrast** in the market read (their CP/DP = admin vs serving pods, still a central per-message proxy — same words, different promise); the **failover-vs-escalation twin beat** (scripted student 5xx → teacher answers as `model_route`; OOD → same teacher as `escalation` — only the audit trail tells them apart).
- **Visual:** map — Models/LLMs + Costing & Policies annotated (AI-LLM lane + identity thread).

## Part 11 — Runtime eval, escalation & observability
- **Ships:** `eval/` confidence / out-of-distribution hooks + escalation-to-teacher policy with logged decisions; `observability/` runtime action audit + off-path behavior detection.
- **Idea:** Governance you can't buy: detect the edge, escalate, and watch what agents actually do — because they improvise.
- **Takeaway:** "The door check tells you what an agent was allowed to do. Observability tells you what it did."
- **Adds:** build the runtime controls the concept parts promised — the **kill switch and human-approval hooks** (Part 5), **injection / exfiltration detection** and **memory-poisoning** checks (6b), and the **incident-response loop** (6a): observability data feeds investigate → contain → postmortem.
- **Adds (2026-08-06, analyst cross-check):** **guardrails as a named runtime layer** — input/behavior/**output** filtering hooks shipping alongside eval; the output side (filter what an agent *emits* before it lands) is the piece 6b's inbound-content stance doesn't cover. Plus the **tool-execution sandbox PEP** from 6a, built here: containment where invented tools actually run.
- **Adds (2026-08-09, build-spec alignment):** the tripwire is **two-stage** (OOD pre-call on the input; calibrated confidence on the student's post-call signal; the answer is discarded before anything acts on it; zero LLM calls, never reads answer content); **eval is a library inside the sidecar**, not a service; **kill = revoke + lifecycle transition** (a killed agent can't re-mint); off-path's sharpest signal = the governed tool logging no-grant access.
- **Visual:** map — Runtime Eval + Observability annotated.

## Part 12 — Ship: the Agent Fleet Governance Layer (finale)
- **Ships:** the assembled open-source reference repo + a clip-on guide for an existing agent stack; invite forks and contribution.
- **Format:** **PDF / document carousel** — swipe through the whole map one Part at a time, with links back to each area (the one format where the detailed map lands legibly on mobile).
- **Idea:** Cost was solved for you by the market. Governance, you build. Here's a starting point — fork it, break it, tell me what's missing.
- **Takeaway:** "Cost was solved for you. Governance, you build. Here's a starting point."
- **CTA:** repo link · star/fork · feedback · "what would you add?"
- **Adds:** **govern the governor** — the layer's own security and **tamper-evident audit** (the gateway is a single point of failure and an attack target) — and make the reference **emit compliance / assurance artifacts** (the evidence Part 4 mapped to frameworks), not just logs.
- **Adds (2026-08-09, build-spec alignment):** `contracts/` leads the module list (the three schemas are the assembly thesis in code); the **12-step demo as the acceptance** ("prove it in one command": compose up, zero keys, --tamper mode); the **adoption-path mirror** (the build order — see, mediate, evaluate, watch — is the rollout order for a real fleet).
- **Visual:** the full map as a carousel + repo/README hero card.

---

## The finale artifact — "pluggable Agent Fleet Governance layer"

A reference implementation that sits **between agents and what they consume**, without changing the agent — a proxy/sidecar built on open standards so it's framework- and provider-agnostic.

- `registry/` — agents, tools, and models registered; lineage records (teacher→student, versions, authority); discovery scoped by applicability. *(Part 8)*
- `gateway/` — three lanes: **MCP proxy** (agent→tool: policy, credential injection, audit), **A2A broker** (agent→agent: discovery, authZ), **AI-LLM router** (agent→model: routing, failover, token metering + cost attribution). Identity-propagation middleware carries the end-user through every lane. *(Parts 9–10)*
- `eval/` — confidence / out-of-distribution hooks and an escalation-to-teacher policy with logged decisions. *(Part 11)*
- `observability/` — runtime action audit and off-path behavior detection. *(Part 11)*
- **Costing & Policies** — token metering, per-agent cost attribution, and policy enforcement. Largely realized in the gateway's AI-LLM lane (metering) plus a policy surface; a dedicated `src/` module is still an open decision (the diagram carries it as the fifth governance box). *(Part 10)*

- **Cross-cutting (from the completeness pass):** **untrusted-content / injection defense** (gateway + observability), **human control** — approval gate + fleet **kill switch** (gateway + eval), **risk tier / accountable owner / lifecycle state** as registry attributes that drive policy, **memory & data governance**, and **assurance-evidence** output. These ride the five boxes rather than adding a sixth module — except **human control**, which the map surfaces as a visible cross-box control.

Design stance: open standards (MCP, A2A), provider-agnostic, sidecar deploy, reference-quality (clarity over completeness).

**Open decision — lock before Part 7:** implementation stack. Python (broadest reach in the agent/MCP ecosystem, safest default) vs. TypeScript (sits closer to the app/gateway tier). Recommendation pending your call.
