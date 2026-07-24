# Week 3 (draft · long-form): "The gateway: an agent has to carry the person, not just the prompt"

*Publish as a LinkedIn **Article** (long-form, ~900 words), like Parts 1 and 2. **Feed image (the single image you upload, portrait 4:5, legible on mobile): `assets/heroweek3-mobile.png` (TODO: generate).** In-article full map (tap to zoom): `assets/architecture-week03.png` (TODO: re-cut as the columnar **Gateway + MCP lit** frame; the current file is the legacy horizontal variant). A short feed teaser (bottom) links to it. Series tag: #GovernableIntelligence*

---

![Governable Intelligence — Part 3: the gateway carries the person, not just the prompt](assets/heroweek3-mobile.png)

**An agent doesn't just answer. It reaches.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
July 29, 2026

Last part ended with a list. The registry tells us what exists: every agent, the tools it can touch, the models it runs on, all joined by lineage. But a list doesn't act. The moment an agent does something, it reaches outward, and how it reaches is where governance holds or breaks.

## An agent has more than one way out

A model has one output: text. An agent has exits. It reaches its **tools**, the systems of record increasingly wrapped as MCP servers (the Model Context Protocol): the CRM, the ERP, the EHR, the payment rail. It reaches **other agents**, handing off work over the emerging agent-to-agent standard (A2A). And it reaches its **models**, the engines it draws on.

Three flows, not one. "Everything goes through the gateway" was a fair assumption when the thing behind the door made a single kind of call. An agent makes three. A checkpoint on one door governs a fraction of what the actor actually does.

Two of those flows are today's subject: how an agent reaches its tools, and how it reaches other agents. The third, how it reaches its models, is next part, because routing a model turns out to be a different kind of decision entirely.

## The gateway is the seam, not the wall

Put one mediated path between the agent and everything it reaches. Every call to a tool or another agent routes through a gateway that does three unglamorous things:

- It **injects credentials**, so the agent never holds the raw secret to your payment rail. It asks; the gateway grants, scoped and short-lived.
- It **enforces policy**, so the question "is this agent allowed to touch this system, for this person, right now" gets answered before the call lands, not after the incident.
- It **audits every call**, so the record is not "an agent ran" but "this actor did this specific deed, on whose behalf, against which system, at what time."

The principle underneath: the agent doesn't change. It routes through. Governance is a pluggable layer the actor sits inside, built on the open standards it already speaks (MCP to tools, A2A to agents), not a rewrite of the agent and not a proprietary SDK it has to adopt.

## The part everyone underestimates: carry the person

Here is the line that separates a real agent gateway from an API gateway wearing the name. An agent acts on behalf of a specific human. The gateway has to carry that person's identity through every hop, so the agent only ever reaches what that person is allowed to see, and only ever returns what they are entitled to receive. Identity travels with the action, not just with the login.

The hard case is composition. When agent A calls agent B, whose identity is on the work B does? Not agent A's. The person's. Delegation without impersonation: B acts for the same human who set A in motion, and the audit trail says so at every link in the chain. Get this wrong and an agent becomes a confused deputy, doing on your behalf what you were never permitted to do, with a log that blames the wrong actor.

This is genuinely unfinished ground. Identity propagation across an A2A hop is not a solved, buy-it-today problem, which is exactly why it belongs in the open layer and not inside one vendor's walls.

## Governance off the hot path

A fair objection: won't a gateway on every call throttle the fleet? It would, if it sat in the pipe. It does not have to. The gateway's job is at the door: check policy, mint a short-lived scoped token, then step aside. The agent talks to the tool directly under that grant. Enforcement at the decision point, not a bottleneck on every token. Governance you can afford to keep switched on.

![The governance layer for an agent fleet. Part 3 lights up the Gateway between the fleet and the tools and agents it reaches: credentials injected, policy enforced, every call audited, the person carried end-to-end.](assets/architecture-week03.png)

*One layer, revealed a piece at a time. Part 2 lit the Registry; Part 3 lights the Gateway over the paths every agent takes to its tools and to other agents.*

## The takeaway

The agent has to carry the person, not just the prompt, through every tool it touches and every agent it calls. A gateway that injects credentials, enforces policy, and audits the deed, while carrying identity end-to-end and staying off the hot path, is how an actor reaches the world without the world having to trust it blindly.

Next part: routing a cheaper model inside that agent. It reads like a cost decision. It is a safety decision, and if you distilled the model yourself, a compliance one too.

Quick gut check for anyone running agents today: when one of your agents calls another, whose identity is on the action the second one takes? If the honest answer is "the first agent's," that is the gap.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

An agent doesn't just answer a question. It reaches: into your tools, and into other agents.
Govern one door and you have governed a fraction of what it does. The real control point is the seam every call runs through.
And the thing that seam has to carry isn't the prompt. It's the person. 👇 (full piece linked below)
