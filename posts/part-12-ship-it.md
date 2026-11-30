# Part 12 (draft · long-form · FINALE): "Ship it: one layer between our agents and everything they reach"

*FORMAT: this ships as a **PDF / document carousel**, not a single feed image. The reader swipes the whole map one Part at a time, and each slide links back to the area it covers. It is the recap finale, and the one format where the detailed map lands legibly on a phone. The full map used as the cover slide is `assets/architecture.png` (EXISTS, the full-reveal master, all boxes lit). Series tag: #GovernableIntelligence. Repo: `<!-- REPO_URL -->` (star / fork CTA at the end).*

*🎬 **Explainer videos (to generate):** from this post, make two NotebookLM Audio Overviews, a **long deep-dive** (~12 min, the whole-series recap) and a **short recap** (~2-3 min). Review each for accuracy, wrap the mp3 with the cover as an mp4, post as native LinkedIn video (or a YouTube upload), then paste the links into the 🎬 Watch callout below (replace the `NOTEBOOKLM_LONG_URL` / `NOTEBOOKLM_SHORT_URL` placeholders).*

---

![The Agent Fleet Governance layer, fully revealed: Registry, Gateway (three lanes plus identity), Runtime Eval, Observability, and Costing & Policies, sitting between a fleet of agents and the tools, other agents, and models they reach.](assets/architecture.png)

**Twelve parts to draw one map. This is the part where we hand it over.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
*(draft — publish slot: 2026-10-07)*

> 🎬 **Prefer to watch?** NotebookLM explainer videos of the whole series:
> **Deep dive** (~12 min): <!-- NOTEBOOKLM_LONG_URL -->_link coming_ &#183; **Quick recap** (~2-3 min): <!-- NOTEBOOKLM_SHORT_URL -->_link coming_

This is Part 12 of the Open Ground series, the finale. Over eleven parts we drew one picture. [Part 1](https://www.linkedin.com/pulse/kimi-k3-solved-your-token-bill-ai-risk-just-moved-up-layer-andy-vadul-m70yc/) made the case that cheap models solved the cost problem and pushed the risk up a layer: we stopped deploying models and started deploying agents, a model wired to tools, memory, and the authority to act. [Part 2](https://www.linkedin.com/pulse/copy-unit-we-govern-agent-model-andy-vadul-cxylc/) named the first move: we **register** the actor, not the model. [Part 3](https://www.linkedin.com/pulse/gateway-agent-has-carry-person-just-prompt-andy-vadul-nhofc/) put a **gateway** between the agent and everything it reaches, so every call is **mediated**, credentialed, and carries the person the agent acts for. [Part 4](https://www.linkedin.com/pulse/routing-model-inside-agent-safety-decision-andy-vadul-vvqee/) showed that routing a task down to a cheaper model inside an acting agent is a safety decision, not a cost one, and [Part 5](<!-- PART05_URL -->) built the answer: **evaluate** the model on live traffic and escalate to the stronger model, or to a human, the moment it reaches the edge of what it knows. [Part 6a](<!-- PART06A_URL -->) and [Part 6b](<!-- PART06B_URL -->) turned to the running agent: it drifts off the path we drew, and sometimes an attacker pushes it off, so we **watch** what it actually did. [Part 7](<!-- PART07_URL -->) closed the last seam, cost and policy, so every agent's spend is **metered** and attributed, and revealed the whole map. Parts [8](<!-- PART08_URL -->), [9](<!-- PART09_URL -->), [10](<!-- PART10_URL -->), and [11](<!-- PART11_URL -->) built each box in code. Registered, mediated, evaluated, watched, metered. This part assembles it and opens it up.

## The whole map, in one layer

The reference is one thing, not six boxes to wire together yourself. It is a **pluggable layer** that sits between our agents and everything they consume, and it does not change the agent. The agent keeps its framework, its prompts, its model calls. It routes through a **proxy** (a small process that stands in front of the agent's traffic and does the governance job before passing the call on) that speaks the open standards the agent already speaks: **MCP** (the Model Context Protocol, the open way to wrap a tool or system of record so an agent can call it) to its tools, and **A2A** (the agent-to-agent protocol, the open way one agent hands work to another) to other agents. Because it rides those standards and treats each vendor as an adapter, it is framework- and provider-agnostic: swap the model vendor, the cloud, or the agent framework, and the governance stays put.

Here is what sits inside it, one folder per governance job we spent the series arguing for:

- **`contracts/`**: the smallest folder and the real product. Three shared schemas — the registry record, the grant, the audit event — that every module writes and reads; no module imports another, and anything that speaks these three can replace any piece. The series argued governance is an integration problem; this folder is that argument, in code.
- **`registry/`**: the fleet's list of itself. Every agent, the tools it can touch, the models it runs on, joined by lineage (the record of which model came from which, teacher to student, version to version) and by the attributes every other module reads: a risk tier, a named accountable owner, a lifecycle state. It is a neutral store we own, reconciled outward to the vendor registries so no single cloud owns the fleet's record of itself.
- **`gateway/`**: the one mediated path, in three lanes. An **MCP proxy** for agent-to-tool calls, over MCP or a plain API (policy, short-lived scoped credentials, audit), an **A2A broker** for agent-to-agent calls (discovery, authorization), and an **AI-LLM router** for agent-to-model calls (routing, failover, token metering). Identity-propagation middleware carries the initiating person through every lane, so the agent only ever reaches what that person may see. The gateway checks at the door and then steps off the hot path: it mints a short-lived token, and the agent and the tool talk directly from there.
- **`eval/`**: the in-production check on the cheaper model. Confidence and out-of-distribution signals (out-of-distribution meaning input unlike anything the model was trained on), an escalation policy that hands the step up to the stronger model or to a human when a signal trips, and a logged decision every time. The human-approval gate lives on the tool lane and the kill switch at the door — revoke the grants, close the record so no fresh one can be minted — but both fire on the signals this module raises: one agent, or the whole fleet, halted on command.
- **`observability/`**: the record of what the agent actually did, set against what it was allowed to do. A runtime action audit and off-path detection, wired into an incident-response loop (watch, investigate, contain, write the postmortem). This is where detection of prompt injection and data exfiltration lives, the defense against an agent talked into misusing the permissions it legitimately holds.
- **Costing & Policies**: token metering and cost attribution, every call priced and tied to the agent, the person, the budget it bills, and the run; budgets enforced as a hard stop rather than reported after the fact; and a close-out that reconciles the total against the provider's own report. Plus a policy surface every lane enforces. It rides the gateway's model lane rather than adding a sixth module, and it meters the value an agent returns, not only the tokens it burns.

> [placeholder: repo tree / module map screenshot — TODO once the reference layer is assembled]

## A clip-on for the agent stack we already run

The layer does not ask us to rebuild anything. It clips onto an agent stack that already exists: point the agent's tool, agent, and model traffic at the proxy, register what we have, and the governance is on. That is the design stance the whole series has held to, reference-quality over production-complete, clarity over coverage. It is something to read, fork, and break, not a finished product to buy.

> [placeholder: quickstart / clip-on config example — TODO once the reference layer is assembled]

## Prove it in one command

The repo ships its own acceptance: `docker compose up`, zero API keys, and a demo script that walks fifteen steps on one small cast — three agents, two tools, a teacher and a student — printed under the scorecard from [Part 7](<!-- PART07_URL -->), the same test we would put to any vendor. **An agent on its own authority:** a scheduled agent with no one behind it reads a record over MCP and again as a plain API, is refused the record its owner could see but it can't, and hits a budget hard stop that only an audited override lifts; later, a killed agent halts and can't mint its way back. **Agent to agent:** a handoff that carries the person across the hop and rolls its cost up to the run that started it. **An agent acting for a person:** the door stripping what the agent wasn't entitled to, a denial on camera, a record scoped to her, a write parked on human approval. **The cost close-out:** the same teacher answering for two different reasons, an outage failover and an out-of-distribution escalation, told apart only by the audit trail; then every model call priced, attributed, reconciled against the provider's own report, and exported. **The proof:** an ungoverned call caught, and a trail that verifies, including a mode that corrupts one byte on purpose so you can watch verification fail. Fifteen steps, one command, every claim in the series ending in a green check or a red one. The scorecard's last two items, a real-time and a batch workflow, are the test for whatever orchestrator runs on top; we don't ship one, but the grants, budgets, revocation, and trail those tests lean on are all here. And the order we built it in — see everything, then mediate, then evaluate and watch — is the order to roll it out on a real fleet.

## Govern the governor

One honest problem sits under all of this. The gateway is a single point of failure and an obvious target. Every credential, every identity, every audit trail runs through it, so an attacker who owns the governor owns the fleet. A governance layer that cannot govern itself is theater. So the reference has to secure itself the way it secures everything else: least privilege on its own components, its own identity and secrets handled exactly as it handles an agent's, and a **tamper-evident audit** (a log written so that any later edit to it is detectable, for example by chaining each entry to a hash of the one before it). The record that proves what an agent did is only worth keeping if we can also prove no one went back and rewrote it.

## Evidence, not just logs

A log answers "what happened." An auditor asks a harder question: "show me you meet the standard." So the reference emits **assurance artifacts**, the evidence mapped to the frameworks a reviewer actually works from (NIST AI RMF, the EU AI Act, ISO 42001), rather than a raw stream of events for someone to reconstruct after the fact. Lineage becomes provenance evidence. The identity thread becomes access evidence. The escalation log becomes human-oversight evidence. The layer produces the paperwork as a byproduct of running, so proving governance is a query we can answer on demand instead of a scramble before a review.

> [placeholder: sample assurance-artifact export — TODO once the reference layer is assembled]

## The through-line

We opened this series with one observation: the market solved cost for us. Cheaper models arrived, kept arriving, and the token bill stopped being the hard part. No one is going to hand us governance the same way. There is no vendor whose commercial interest is a neutral layer we own, one that spans every cloud and answers to none of them. That layer we have to build, in the open, together. What ships with this post is a first cut of it.

## The takeaway

> Cost was solved for us. Governance, we build. Here's a starting point.

The repo is here: `<!-- REPO_URL -->`. Star it if this map matches the problem you are actually living. Fork it if you want to change how a piece works, because a reference is meant to be argued with, not adopted whole. And open one issue with the single thing you would add, the box we are missing, the standard we should ride, the attack we did not cover. You have been reading along for twelve parts. Now tell us what's missing.

> [placeholder: repo README hero card — TODO once the reference layer is assembled]

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the carousel; first 3 lines land before the "…see more" fold)

Twelve parts to draw one map: register the agent, mediate every call, evaluate the cheap model, watch what it does, meter what it spends.
Now it's one pluggable layer that clips onto the agent stack we already run, without changing the agent, on open standards, open to fork.
Cost was solved for us. Governance, we build. Here's a starting point. 👇 (full carousel + repo linked below)
