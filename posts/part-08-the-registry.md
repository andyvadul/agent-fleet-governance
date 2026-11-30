# Part 8 (draft · long-form · BUILD): "The registry: we own the list of the fleet, or a vendor does"

*Publish as a LinkedIn **Article** (long-form BUILD post, ~800-1000 words), like Parts 2 and 3. **Feed image (the single portrait 4:5 image you upload, legible on mobile): `assets/heropart8-mobile.png`** (TODO). In-article full map (tap to zoom): `assets/architecture-part08.png` (TODO: Registry + Agents annotated with the `registry/` module names, plus sync arrows out to the vendor registries: AgentCore, Unity Catalog, Entra/Agent 365, Workato). Series tag: #GovernableIntelligence. **The repo behind this series is now public: link it in the first comment.***

*🎬 **Explainer videos (to generate):** from this post, make two NotebookLM Audio Overviews, a **long deep-dive** (~10 min) and a **short recap** (~2-3 min). Review each for accuracy, wrap the mp3 with `heropart8.png` as an mp4, post as native LinkedIn video (or a YouTube upload), then paste the links into the 🎬 Watch callout below (replace the `NOTEBOOKLM_LONG_URL` / `NOTEBOOKLM_SHORT_URL` placeholders).*

---

![Governable Intelligence, Part 8: we own the list of the fleet, or a vendor does](assets/heropart8-mobile.png)

**Every fleet keeps a list of itself. The only real question is who owns it.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
*(draft — publish slot: 2026-09-09)*

> 🎬 **Prefer to watch?** NotebookLM explainer videos of this piece:
> **Deep dive** (~10 min): <!-- NOTEBOOKLM_LONG_URL -->_link coming_ &#183; **Quick recap** (~2-3 min): <!-- NOTEBOOKLM_SHORT_URL -->_link coming_

This is Part 8 of the Open Ground series, and the first one where we stop arguing and start shipping code. [Part 2](https://www.linkedin.com/pulse/copy-unit-we-govern-agent-model-andy-vadul-cxylc/) named the first primitive: we register the actor, not the model. Not a catalog of models but a record of every agent, the tools it can reach, the models it runs on, and its lineage, joined on one list that answers to no single vendor. We called it the registry for all. [Part 3](https://www.linkedin.com/pulse/gateway-agent-has-carry-person-just-prompt-andy-vadul-nhofc/) put a gateway over the paths that actor takes to its tools and to other agents. [Part 7](<!-- PART07_URL -->) revealed the whole map, five governance seams over the fleet, and made a promise: build it in the open, one component per part. This is that build. It starts where governance has to start, with the list itself.

## What ships: the estate we can see

The `registry/` module records three classes of thing and joins them into one graph.

**Agents**, each with an identity, a named human owner, its standing authority (what it is allowed to do), and a lifecycle so it is onboarded and offboarded like an employee. **Tools**, meaning the MCP servers an agent may touch. MCP is the Model Context Protocol, the open wrapper that exposes a system of record (a CRM, an ERP, a payment rail) as something an agent can call. **Models**, every one in the portfolio, and for any model we distilled ourselves, its **lineage**: the record of which larger teacher model trained which smaller student, on what data, evaluated against what, which version runs, and inside which agent.

Registering a thing is not the same as advertising it. Everything gets registered, because that is the audit baseline, and we can't prove what we never recorded. Discovery, though, is scoped by applicability: a narrow single-team tool stays on the record and stays out of the shared catalog.

> [Code walkthrough: a single `register()` call that writes one agent with its tools, its model and lineage, and its governance attributes, then a `discover()` call showing scoped visibility — TODO once src/registry/ is implemented]

> [Demo: the week-8 cast — two agents, two tools, a teacher and a student model, running fully **ungoverned**: direct tool calls that the governed records server logs as access-with-no-grant. The invisible fleet, made runnable. Every following part clips one control onto this same cast — TODO once demo/ lands]

## The spine under the list

The registry is the first module, but the first code is smaller than a module: three shared schemas the whole layer agrees on. The **registry record** (what exists, with lineage, owner, risk tier, lifecycle), the **grant** (authority minted for an agent, on a person's behalf), and the **audit event** (one tamper-evident record of every governed act). Every component to come is an adapter around these three contracts, and no module imports another. The series has argued that governance is an integration problem; the contracts are that argument, in code.

## The part the market sells only as a wall

Here is the honest state of play, because the easy version of this pitch is already out of date. Cross-cloud registry sync ships today. Microsoft Agent 365 (generally available since May 2026) pulls agents out of AWS Bedrock, Google Vertex, Salesforce Agentforce, and Databricks into one registry, with identity attached, for roughly $15 per user per month. That is a real product doing a hard thing well.

But it flows one way, into Microsoft's control plane, and every shipping option has the same shape: some vendor's registry becomes the source of truth for your fleet. So the open question stopped being *can it sync* and became *whose list is authoritative*.

Our answer is a neutral store we own, wrapped in a **bidirectional sync** layer. Bidirectional sync means reconciliation that runs both directions: a change we make lands in the vendor's registry, and a change made in the vendor's registry lands back in ours, so neither copy drifts from the other. The store speaks open schemas so no vendor owns the shape of the record: **OASF** (the Open Agentic Schema Framework, a neutral, community-governed format for describing an agent), the official **MCP Registry** (the community-run index of MCP servers that anyone can also run privately) for tools, and **A2A Agent Cards** (the small public capability description an agent publishes under the agent-to-agent standard, so others can find it and know how to reach it) for discovery.

The demo makes it concrete. An agent is registered in AWS AgentCore, reconciled into our neutral store, then migrated to Databricks Unity Catalog and on to Microsoft Entra / Agent 365, and it stays in step across all three, because our store holds the truth and reconciles outward to each cloud. That is the open answer to Agent 365: the same cross-cloud sync, without conceding that a walled garden owns the list of our own fleet.

> [Code walkthrough: the migration demo — one agent moves across AgentCore, Unity Catalog, and Entra while the neutral store keeps all copies reconciled, with a diff view proving no drift — TODO once src/registry/ is implemented]

## The attributes everything downstream reads

The registry is also the shelf where the rest of the layer reads its policy inputs. We register these once, and every other component reads them off the same record:

- a **standing authority** ceiling — the tools, agents, and model tiers this agent may ever be granted. When the gateway mints a grant it intersects the request with this ceiling, so an agent can ask for more and simply not receive it;
- a **risk tier**, so an agent that drafts meeting summaries and one that moves money do not inherit the same controls;
- a **named accountable owner**, a specific human rather than a team alias;
- a **lifecycle state** (promote → version → deprecate → decommission → rollback), so a change to an agent is a governed event, not a quiet redeploy;
- the **memory and data surfaces** an agent touches, so we know what it can read and retain before it reads or retains anything.

These earn their place because the rest of the layer depends on them. The gateway reads the risk tier to decide whether a call needs a human first. The eval layer reads lineage to know which teacher to escalate a shaky answer back to. Observability reads the data surfaces to notice when an agent has wandered off them.

## Registered at birth, enforced by environment

A registry only governs the agents that are in it, and the ones to fear are the dev experiments that never enroll. We can't compel a process on a laptop to register itself, so the layer uses three quieter forces. **Credentials**: agents never hold raw provider keys — model access flows through the gateway under a grant, and grants are minted only for registered agents, so registration is the price of any model call, in dev too. **Reconciliation**: the same sync that keeps vendor registries in step doubles as a detector — an actor a cloud registry knows and our store doesn't is a shadow agent, surfaced by name. **The pipeline**: promotion to UAT or production gates on one registry lookup — no record, no deploy — which is what makes day-one registration a habit rather than a hope.

One distinction keeps this clean. The lifecycle state (registered → promoted → deprecated → decommissioned) is the actor's *maturity*. Where it runs is a separate map on the same record — dev, UAT, prod, each with the revision live there — so "which version is in production" is a registry query, not a spreadsheet. And how strictly each environment enforces is gateway *policy*: dev observes and permits, production enforces. One identity per actor, one list, environments differing by policy rather than architecture.

> **On the scorecard.** The registry is where items 1 through 3 start: no record, no grant. When the door arrives next part, it mints nothing for an agent the registry doesn't know. The standing authority on the record is the ceiling every grant is cut from, including for an agent that runs on its own schedule with no one behind the work, and the named owner on that record is the human such an agent still answers to. Demo step: *Seen*.

![The governance layer for an agent fleet. Part 8 fills in the Registry over the Agents it governs: the registry/ module annotated with its parts, and bidirectional sync arrows out to AgentCore, Unity Catalog, Entra/Agent 365, and Workato.](assets/architecture-part08.png)

*One layer, revealed a piece at a time. Part 2 lit the Registry as a concept; Part 8 fills it in with the module that ships it and the sync arrows reaching out to every vendor's registry.*

## The takeaway

We can't govern what we can't see, and we can't own the fleet if a vendor owns the registry. The list of what exists is the ground everything else stands on, so we hold it on open standards, in a store we own, reconciled with every cloud rather than captured by one.

Next part: the gateway we ship. Lanes 1 and 2, the MCP proxy that mediates how an agent reaches its tools and the A2A broker that mediates how it reaches other agents, with untrusted content and a human-approval gate built into the boundary.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

Cross-cloud registry sync ships today. Microsoft Agent 365 pulls your agents out of AWS, Google, and Databricks into one list.
Into Microsoft's list. Every shipping option makes some vendor's registry the source of truth for your fleet.
So we built the open answer: one neutral store we own, synced both ways to all of them. 👇 (full piece linked below)
