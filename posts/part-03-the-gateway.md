# Part 3 (posted 2026-07-29 · long-form): "The gateway: an agent has to carry the person, not just the prompt"

*Live: https://www.linkedin.com/pulse/gateway-agent-has-carry-person-just-prompt-andy-vadul-nhofc/*

*Publish as a LinkedIn **Article** (long-form, ~1,100 words), like Parts 1 and 2. **Feed image (the single image you upload, portrait 4:5, legible on mobile): `assets/heropart3-mobile.png`.** In-article full map (tap to zoom): `assets/architecture-part03.png` — the columnar **Gateway + MCP Servers lit** frame. A short feed teaser (bottom) links to it. Series tag: #GovernableIntelligence*

*🎬 **Explainer videos (to generate):** from this post, make two NotebookLM Audio Overviews, a **long deep-dive** (~10 min) and a **short recap** (~2-3 min). Review each for accuracy, wrap the mp3 with `heropart3.png` as an mp4, post as native LinkedIn video (or a YouTube upload), then paste the links into the 🎬 Watch callout below (replace the `NOTEBOOKLM_LONG_URL` / `NOTEBOOKLM_SHORT_URL` placeholders).*

---

![Governable Intelligence, Part 3: the gateway carries the person, not just the prompt](assets/heropart3-mobile.png)

**An agent doesn't just answer. It reaches.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
July 29, 2026

> 🎬 **Prefer to watch?** NotebookLM explainer videos of this piece:
> **Deep dive** (~10 min): <!-- NOTEBOOKLM_LONG_URL -->_link coming_ &#183; **Quick recap** (~2-3 min): <!-- NOTEBOOKLM_SHORT_URL -->_link coming_

This is Part 3 of the Open Ground series. [Part 1](https://www.linkedin.com/pulse/kimi-k3-solved-your-token-bill-ai-risk-just-moved-up-layer-andy-vadul-m70yc/) enunciated that cheap models solved the cost problem and moved the risk up a layer: we no longer deploy a model, we deploy an agent, a model wired to tools, memory, and the authority to act, and governing a fleet of them is an integration problem, not a build one. [Part 2](https://www.linkedin.com/pulse/copy-unit-we-govern-agent-model-andy-vadul-cxylc/) named the first primitive: we register the actor, not the model. That registry tells us what exists, every agent, the tools it can touch, the models it runs on, all joined by lineage, on one record that spans every cloud and answers to no single vendor.

But a registry is a list, and a list doesn't act. The moment an agent does something, it reaches outward, and how it reaches is where governance holds or breaks.

## An agent has more than one way out

A model has one output: text. An agent has exits. It reaches its **tools**, the systems of record increasingly wrapped as MCP servers (the Model Context Protocol): the CRM, the ERP, the EHR, the payment rail. It reaches **other agents**, handing off work over the emerging agent-to-agent standard (A2A). And it reaches its **models**, the engines it draws on.

Three flows, not one. "Everything goes through the gateway" was a fair assumption when the thing behind the door made a single kind of call. An agent makes three. A checkpoint on one door governs a fraction of what the actor actually does.

Two of those flows are today's subject: how an agent reaches its tools, and how it reaches other agents. The third, how it reaches its models, is next part, because routing a model turns out to be a different kind of decision entirely.

## The gateway is the conduit, not the wall

Put one mediated path between the agent and everything it reaches. Every call to a tool or another agent routes through a gateway that does three unglamorous things:

- It **injects credentials**, so the agent never holds the raw secret to our payment rail. It asks; the gateway grants, scoped and short-lived.
- It **enforces policy**, so the question "is this agent allowed to touch this system, for this person, right now" gets answered before the call lands, not after the incident.
- It **makes every call auditable**: the grant it mints carries the actor and the person it acts for, so wherever the call lands the trail reads not "an agent ran" but "this actor did this specific deed, on whose behalf, against which system, at what time."

The principle underneath: the agent doesn't change. It routes through. Governance is a pluggable layer the actor sits inside, built on the open standards it already speaks (MCP to tools, A2A to agents), not a rewrite of the agent and not a proprietary SDK it has to adopt.

## The part everyone underestimates: carry the person

Here is the line that separates a real agent gateway from an API gateway wearing the name. An agent acts on behalf of a specific human. The gateway has to carry that person's identity through every hop, so the agent only ever reaches what that person is allowed to see, and only ever returns what they are entitled to receive. Identity travels with the action, not just with the login.

The hard case is composition. When agent A calls agent B, whose identity is on the work B does? Not agent A's. The person's. Delegation without impersonation: B acts for the same human who set A in motion, and the audit trail says so at every link in the chain. Get this wrong and an agent becomes a confused deputy, doing on our behalf what we were never permitted to do, with a log that blames the wrong actor.

This is genuinely unfinished ground. Identity propagation across an A2A hop is not a solved, buy-it-today problem, which is exactly why it belongs in the open layer and not inside one vendor's walls.

## Where the market actually is

Look at what ships today and the pattern holds: the plumbing is largely solved, the person is not. Amazon's [Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/gateway.html) is the most complete on the agent lanes, with vaulted credentials, MCP tools, and agent-to-agent calls all generally available, though it routes models only within a single family and governs only the agents that live on Bedrock. [Databricks](https://www.databricks.com/blog/ai-governance-data-ai-summit-2026-whats-new-unity-ai-gateway) began life as a model router, so that lane is its strength, with MCP arriving and no native agent-to-agent brokering yet. Microsoft routes and meters the model lane through [API Management](https://learn.microsoft.com/en-us/azure/api-management/genai-gateway-capabilities) and gives each agent its own identity in [Entra](https://learn.microsoft.com/en-us/entra/agent-id/agent-on-behalf-of-oauth-flow), with agent-to-agent still in preview. Google wrote the A2A spec, yet its three lanes are split across products: [Apigee](https://cloud.google.com/blog/products/ai-machine-learning/mcp-support-for-apigee) for tools and routing, [Vertex Agent Engine](https://discuss.google.dev/t/launched-the-a2a-protocol-is-now-natively-integrated-on-vertex-ai-agent-engine/264045) for agent-to-agent. [ServiceNow](https://www.servicenow.com/community/grc-blog/servicenow-ai-gateway-securing-the-next-phase-of-enterprise-ai/ba-p/3472541) speaks both MCP and A2A natively, but A2A sits outside its own gateway's governance, and spend is counted in "assists" rather than tokens. [Workato](https://www.workato.com/the-connector/enterprise-ai-gateway/)'s "AI gateway" is really a governed action layer over thousands of business apps: strong on tools and delegated identity, lighter on model routing.

Open source goes further than most expect. [LiteLLM](https://github.com/BerriAI/litellm), one of the most widely used open-source LLM gateways, routes and meters models across providers and now brokers tools and agents too; [Envoy AI Gateway](https://github.com/envoyproxy/ai-gateway) and [Higress](https://github.com/higress-group/higress) bring the model lane to the service mesh; and [agentgateway](https://agentgateway.dev), recently donated to the Linux Foundation, is purpose-built to carry all three lanes, tools, agents, and models, in a single open data plane. So the parts exist, in walled clouds and open repos alike. What no one has cleanly solved, commercial or open, is the hard half of this post: carrying a single person's identity, unbroken, across an agent-to-agent hop, so the second agent acts for the human and the audit trail proves it. That is the seam still worth building in the open.

## Governance off the hot path

A fair objection: won't a gateway on every call throttle the fleet? It would, if it sat in the pipe. It does not have to. The gateway's job is at the door: check policy, mint a short-lived scoped token, then step aside. The agent reuses that token across calls, and the tool validates it locally, so a whole burst of calls touches the gateway only when the token is minted. The rare call that needs a fresh, per-request decision rides a checkpoint beside the tool rather than a round-trip to the center. Enforcement at the decision point, not a bottleneck on every token. Governance we can afford to keep switched on.

![The governance layer for an agent fleet. Part 3 lights up the Gateway between the fleet and the tools and agents it reaches: credentials injected, policy enforced, every call audited, the person carried end-to-end.](assets/architecture-part03.png)

*One layer, revealed a piece at a time. Part 2 lit the Registry; Part 3 lights the Gateway over the paths every agent takes to its tools and to other agents.*

## The takeaway

The agent has to carry the person, not just the prompt, through every tool it touches and every agent it calls. A gateway that injects credentials, enforces policy, and audits the deed, while carrying identity end-to-end and staying off the hot path, is how an actor reaches the world without the world having to trust it blindly.

Next part: routing a cheaper model inside that agent. It reads like a cost decision. It is a safety decision, and if we distilled the model ourselves, a compliance one too.

Quick gut check for anyone running agents today: when one of our agents calls another, whose identity is on the action the second one takes? If the honest answer is "the first agent's," that is the gap.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

An agent doesn't just answer a question. It reaches: to our tools, and to other agents.
Govern one door and we have governed a fraction of what it does. The real control point is the conduit every call runs through.
And the thing that conduit has to carry isn't the prompt. It's the person. 👇 (full piece linked below)
