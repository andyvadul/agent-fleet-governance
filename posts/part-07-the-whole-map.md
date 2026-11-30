# Part 7 (draft · long-form): "Cost, policy, and the whole map"

*Publish as a LinkedIn **Article** (long-form, ~1,000-1,200 words; this is the reveal, so it can run a touch longer), like Parts 1-3. **Feed image (the single portrait 4:5 image you upload, legible on mobile): `assets/heropart7-mobile.png`** (TODO: generate). In-article full map (tap to zoom): `assets/architecture.png` — the **full-reveal master**, every box lit (EXISTS). A short feed teaser (bottom) links to it. **This is the reveal: the repo flips public with this post — link `agent-fleet-governance` in the first comment.** Series tag: #GovernableIntelligence*

*🎬 **Explainer videos (to generate):** from this post, make two NotebookLM Audio Overviews, a **long deep-dive** (~10 min) and a **short recap** (~2-3 min). Review each for accuracy, wrap the mp3 with `heropart7.png` as an mp4, post as native LinkedIn video (or a YouTube upload), then paste the links into the 🎬 Watch callout below (replace the `NOTEBOOKLM_LONG_URL` / `NOTEBOOKLM_SHORT_URL` placeholders).*

---

![Governable Intelligence, Part 7: the whole map. Registry, Gateway, Runtime Eval, Observability, and Costing & Policies over the agents, MCP servers, and models they govern](assets/heropart7-mobile.png)

**Six posts drew one map. Here it is whole, with the last piece filled in.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
*(draft — publish slot: 2026-09-02)*

> 🎬 **Prefer to watch?** NotebookLM explainer videos of this piece:
> **Deep dive** (~10 min): <!-- NOTEBOOKLM_LONG_URL -->_link coming_ &#183; **Quick recap** (~2-3 min): <!-- NOTEBOOKLM_SHORT_URL -->_link coming_

This is Part 7 of the Open Ground series, and it is the reveal. Six posts built toward one picture; this is where we put it on the table whole. [Part 1](https://www.linkedin.com/pulse/kimi-k3-solved-your-token-bill-ai-risk-just-moved-up-layer-andy-vadul-m70yc/) made the case that cheap models solved the cost problem and moved the risk up a layer: we no longer deploy a model, we deploy an agent, a model wired to tools, memory, and the authority to act, and governing a fleet of them is the open work. [Part 2](https://www.linkedin.com/pulse/copy-unit-we-govern-agent-model-andy-vadul-cxylc/) named the first primitive: we register the actor, not the model, on one record that spans every cloud. [Part 3](https://www.linkedin.com/pulse/gateway-agent-has-carry-person-just-prompt-andy-vadul-nhofc/) put a gateway on every path an agent takes to its tools and to other agents, so it carries the person it acts for, not just the prompt. [Part 4](https://www.linkedin.com/pulse/routing-model-inside-agent-safety-decision-andy-vadul-vvqee/) showed that routing a task down to a cheaper model inside an acting agent is a safety decision, not a cost one. [Part 5](<!-- PART05_URL -->) said the check for whether a model can handle a task has to run in production, with the agent escalating to a stronger model, or to a human, when it reaches the edge of what it knows. And Parts [6a](<!-- PART06A_URL -->) and [6b](<!-- PART06B_URL -->) showed the two ways an agent leaves the path we drew for it: it drifts off on its own, and it gets pushed, when the content it reads carries an attack.

Five of the map's boxes are lit. One seam is still dark, and it is the one the finance owner asks about first.

## The last seam: cost and policy

An agent runs on **tokens**, the small chunks of text a model reads and writes, and every model provider bills by them. A fleet of agents, each calling models all day, spends real money the moment it goes to work. So the last governance box is **cost and policy**, and it does three plain jobs.

It **meters tokens**: it counts what every agent consumes, model by model, call by call, so the spend is a number we can see rather than a surprise at month end.

It **attributes cost**: it ties that spend back to the agent that ran it up, and to the person it acted for, so "the AI bill" resolves into "this agent, doing this work, for this team, cost this much."

It **enforces policy**: the rules that sit in front of both the spend and the action. A budget an agent cannot exceed, a rate it cannot outrun, a model it is not cleared to call, a system it may not touch. Policy is where "allowed" stops being a hope and becomes a control that answers before the call lands.

Much of this rides the lane we already built. The gateway that carries a person's identity to the model is the same place we count the tokens and check the spend, so metering and policy are not a new pipe bolted on, but the meter and the rule-book on a pipe already laid.

## What a complete picture also carries

With that seam closed, the five boxes cover the operational work: register the actor, mediate its reach, evaluate it live, watch what it does, and meter what it spends. But a map of controls is only half of a governance model. The other half is about proportion, ownership, and who is holding the switch, and it rides across the boxes rather than adding new ones.

**Proportion.** Not every agent earns the same scrutiny. An agent that drafts meeting notes and an agent that moves money are not the same risk, and treating them alike either smothers the first or under-guards the second. So every agent carries a **risk tier**, a simple grade for how much harm it could do, and the controls scale to it. Governance sized to what an agent can actually reach.

**Ownership.** Every agent answers to a named human. Not a shared inbox, a specific person, the owner accountable for what that agent does. An actor with real authority and no owner is the gap every incident review eventually lands on.

**Human control.** Two controls sit across the middle of the map instead of inside one box. An **approval gate**: a high-consequence step can require a person to say yes before it happens. And a **kill switch**: one way to halt a single agent, or the whole fleet, when something goes wrong. Autonomy we can stop is autonomy we can afford to grant.

**Value, not just cost.** Spend is the easy thing to picture and the easy thing to fixate on. The more useful measure is what an agent returns for what it costs. A cheap agent that produces nothing is not a saving. The same box that counts tokens is where we start counting worth.

**The stance underneath.** All of this expresses a choice, so we should name it: we favour **allow-and-observe** over lock-it-down. Give an agent room to act and watch closely what it does, rather than caging it until it is useless. A fleet we lock down never gets registered in the first place; it runs in the shadows where no control reaches it. Governance has to fit the culture it governs, or the culture quietly routes around it.

## The scorecard we'll hold it to

A map is a claim. Before we build, we should say how we'll know it works, and the honest test is the one we would put to any vendor selling this layer: show it live, on public synthetic data anyone can load, let us change one thing on the spot, and hand over the raw records afterward so we can check the claims ourselves. Six items, and every build part from here says which ones it moves.

1. **An agent on its own authority.** A scheduled agent, with no person behind the work, reaches a tool wrapped in MCP and the same tool as a plain API. Its registered authority is the ceiling, its budget is a hard stop, and revoking it halts it.
2. **Agent to agent.** One agent hands work to another. Every hop is authorized and recorded, and the cost rolls up to the work that started it.
3. **An agent acting for a person.** The person is on every record, what they may see bounds what the agent returns, and a consequential write waits for a human.
4. **The cost close-out.** Every model call is metered, priced, attributed to the agent, the person, and the budget it bills, and reconciled against the provider's own report.
5. **A real-time workflow.** A person's request runs end to end in seconds, and either completes or hands off to a human, with the person carried throughout.
6. **A batch workflow.** A scheduled run over a whole cohort, with review, a restart that doesn't duplicate work, a budget stop, and a way to halt it mid-run.

The first four test the layer itself, and the repo answers them with a demo anyone can run. The last two test the orchestrators that run work on top of it. We don't build an orchestrator, but anything that claims to run under this layer should pass them.

## From arguing to building

That is the whole map: five governance boxes, Registry, Gateway, Runtime Eval, Observability, and Costing and Policies, sitting over the resource layer they govern, the agents, the MCP servers they reach (tools wrapped in the Model Context Protocol), and the models they run on, with human control laid across the middle.

For six posts we have argued that this layer should exist. Starting now, we build it, in the open, against that scorecard. The repository goes public with this post: one pluggable sidecar the agent does not have to change to adopt, on open standards, provider-agnostic, shipped one box at a time over the next five parts. The link is in the first comment. Fork it, read it, tell us what is missing.

![The full governance layer for an agent fleet, revealed whole: five governance boxes, Registry, Gateway, Runtime Eval, Observability, and Costing & Policies, over the agents, MCP servers, and models they govern, with human control laid across the Gateway and Runtime Eval.](assets/architecture.png)

*One layer, revealed a piece at a time, now shown whole. Parts 2 through 6 lit each box in turn; Part 7 fills the last one and turns from the argument to the build.*

## The takeaway

Here's the layer, registered, mediated, evaluated, watched, and metered. We're going to build it in the open.

Next part: we stop drawing and start shipping. First box on the map, first module in the repo, the Registry, the neutral record of every agent, tool, and model, one we own outright instead of renting a view of from a vendor.

One question to sit with before the build begins: of all the agents running in your organization right now, for how many could you name the single human who owns them? If the honest answer is "not all," the map already has a use.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

Six posts drew one map: register the actor, mediate its reach, evaluate it live, watch what it does.
This is the seventh, and the last piece, cost and policy, plus the part no vendor control plane covers: who owns each agent, and who can hit the switch.
Here's the whole layer, and the day we stop arguing for it and start building it in the open. 👇 (full piece linked below)
