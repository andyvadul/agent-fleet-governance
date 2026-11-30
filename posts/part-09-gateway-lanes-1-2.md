# Part 9 (draft · long-form · BUILD): "Building the gateway: an agent routes through it, and never has to change"

*Publish as a LinkedIn **Article** (long-form, ~800–1,000 words), like Parts 1–3. **Feed image (the single image you upload, portrait 4:5, legible on mobile): `assets/heropart9-mobile.png` — TODO.** In-article full map (tap to zoom): `assets/architecture-part09.png` — TODO: the columnar **Gateway + MCP Servers** frame, now annotated with the module names, both the **MCP** (agent→tool) and **A2A** (agent→agent) lanes lit. A short feed teaser (bottom) links to it. Series tag: #GovernableIntelligence*

*🎬 **Explainer videos (to generate):** from this post, make two NotebookLM Audio Overviews, a **long deep-dive** (~10 min) and a **short recap** (~2-3 min). Review each for accuracy, wrap the mp3 with `heropart9.png` as an mp4, post as native LinkedIn video (or a YouTube upload), then paste the links into the 🎬 Watch callout below (replace the `NOTEBOOKLM_LONG_URL` / `NOTEBOOKLM_SHORT_URL` placeholders).*

---

![Governable Intelligence, Part 9: the gateway we build, lanes 1 and 2 — an agent routes through a sidecar and never changes](assets/heropart9-mobile.png)

**We drew the gateway in Part 3. Now we build it, and the agent doesn't change a line.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
*(draft — publish slot: 2026-09-16)*

> 🎬 **Prefer to watch?** NotebookLM explainer videos of this piece:
> **Deep dive** (~10 min): <!-- NOTEBOOKLM_LONG_URL -->_link coming_ &#183; **Quick recap** (~2-3 min): <!-- NOTEBOOKLM_SHORT_URL -->_link coming_

This is Part 9 of the Open Ground series, and the first of the build. Parts 1 through 7 made the case; now we write the layer, one component per part. Part 8 shipped the registry, the record of every actor in the fleet. This part starts the gateway.

[Part 3](https://www.linkedin.com/pulse/gateway-agent-has-carry-person-just-prompt-andy-vadul-nhofc/) drew the shape of it: an agent has more than one way out, so the gateway has more than one lane. It reaches its tools, it reaches other agents, and it reaches its models, and whichever way it reaches, the gateway has to carry the initiating person's identity the whole way, so the agent only ever touches what that person is allowed to see. [Part 6b](<!-- PART06B_URL -->) drew the threat that rides those same paths: an agent reads untrusted content, a tool result or another agent's message, and that content carries instructions that hijack it into acting with its own legitimate credentials.

Two ideas, one boundary. This part builds it: lanes 1 and 2, the paths from an agent to its tools and to other agents.

## Two lanes, one sidecar

The gateway ships as a **sidecar**: a companion process that sits beside the agent and mediates its outbound calls, so the agent's own code never changes. The agent asks for a tool the way it always did; the sidecar decides whether the call is allowed, attaches who is asking, and records what happened. Pluggable means exactly this. We wrap the agent, we don't rewrite it.

Two of an agent's exits get built here:

- The **MCP proxy** is lane 1, the agent-to-tool path. MCP, the Model Context Protocol, is the open standard for wrapping a system of record, our CRM, our EHR, our payment rail, as something an agent can call. The proxy sits on that path and governs it.
- The **A2A broker** is lane 2, the agent-to-agent path. A2A is the emerging standard for one agent handing work to another. The broker is the piece that finds the right agent and authorizes the handoff.

Lane 3, the agent-to-model path, is next part, because routing a model turns out to be a different kind of decision.

## Thin lanes, open mapping

We build the two lanes as thin reference proxies, small enough to read in one sitting, because every line here has to earn an explanation. That is a deliberate choice against the other road, adopting a shipped gateway as the base. A capable open data plane already exists — **agentgateway**, Apache-licensed, now stewarded by the Linux Foundation, carries all three lanes — and in production it is the right substrate: each lane's module notes map onto it directly. The reference builds its own lanes anyway, for the reason references exist: to show the seams the shipped products don't carry, the initiating person crossing the agent-to-agent hop, and escalation triggered by safety rather than availability. Run agentgateway in production; read this to know what to demand of it.

## Lane 1: the MCP proxy, what an agent may touch

When an agent calls a tool, the proxy does three plain things before the call lands:

- It **checks policy**: is this agent, registered and known, allowed to touch this system, for this person, right now.
- It **injects credentials**: the agent never holds the raw secret to our payment rail; it asks, and the proxy hands back a credential scoped to the task.
- It **audits the call as an action**, not a message: the record names the agent, the person it acts for, the system it hit, and the time.

The design that keeps this affordable is mint-then-step-aside, and it splits the job in two, the way identity architects split theirs. The **door** decides: it mints a **grant**, a short-lived signed token scoped to this person and this agent — which tools it may touch, which agents it may call, which model tiers it may use, with a budget and an expiry. The grant is composed by intersection: the agent's registered authority is the ceiling, the request is the ask, and the grant is what survives both, so an agent can ask for more and simply not receive it. The **proxy** enforces: it validates the grant locally — signature and expiry, no callback to the door — and steps aside, so a burst of calls touches the control plane once, at minting, not per message. In the vocabulary identity architects already use: the door is the PDP, the policy decision point; the proxy and its sibling lanes are PEPs, policy enforcement points. Decide once at the door; enforce everywhere, locally.

And where does the person in the grant come from? Not from the agent's say-so. The door trusts the enterprise's identity provider — Ping, Okta, Entra, any OIDC issuer — and minting is an exchange: the person's token from that provider goes in, gets verified, and the grant comes out anchored to that person. The identity provider is consulted exactly once, at the door. The proxies and brokers downstream never see it; they see only door-signed grants. The person is established by the system the enterprise already trusts, then carried by ours.

The demo makes the deny visible: the cast's second tool is registered, discoverable to its own team, and outside our demo agent's authority. The door strips it from the grant at minting, and when the agent calls it anyway, the proxy refuses and the refusal lands in the audit trail. Most demos show the allow; the governance is the deny.

One more piece makes that honest: the **network fence**. A grant is only a lock if the door has no other key, so a governed MCP server is also fenced at the network: security policy admits only the governed path, the gateway and its sidecars, and a direct connection from anywhere else never reaches the port. The server checks the grant at the application layer; the network keeps ungoverned traffic from arriving to try. The fence matters twice over for a server that cannot validate our grants itself, a third-party MCP server, say: the proxy stays inline for those, and the fence is what stops an agent from stepping around it. And this is not lockdown creeping back in. The fence guards the systems of record we already govern; what an agent invents on its own, a port it opens, a tool it writes, stays allow-and-observe, Part 6a's ground.

> [Code walkthrough: the MCP proxy `authorize()` path — validate the agent's token, mint a scoped grant carrying the user context, inject the target credential, write the audit record — TODO once src/gateway/ is implemented]

## Lane 2: the A2A broker, who an agent may call

When an agent hands work to another agent, the broker does two things: it **discovers** the right agent by capability, scoped by what the registry says is applicable, and it **authorizes** the handoff. The reason this lane exists is the hard part underneath, carrying the person across the hop. Agent B acts for the same human who set agent A in motion, not for agent A, and authority doesn't get laundered on the way. Get that wrong and a low-privilege request reaches a high-privilege capability through a chain of agents, with a log that blames the wrong actor.

One mechanical detail carries the promise: the grant is a signed document, so the broker never edits it. A delegation goes back to the door, which verifies the grant, appends the hop to its delegation chain, and re-signs — the person unchanged, the handoff on the record, and nothing in the chain writable by the parties doing the handing.

This lane is deliberately minimal and marked provisional. A2A is young, and MCP is the reliably reusable building block today, so we build the broker small and honest rather than pretend the standard has settled.

> [Code walkthrough: the A2A broker `discover()` and `authorize()` calls — resolve an agent by capability, carry `user_ctx` through the hop so B acts for the original person, audit the invocation as one link in the action chain — TODO once src/gateway/ is implemented]

## What comes back is untrusted

Part 6b's threat lives on exactly these two lanes, so the defense lives here too. Whatever a tool returns or another agent sends is content, not commands. The proxy treats a tool result the way we treat any input from outside: data to hand back to the agent, never orders for the agent to follow. On top of that, the proxy verifies the MCP server itself before trusting it, so a poisoned or impersonated tool never gets to speak to the agent in the first place. The gateway can say what an agent is allowed to do; treating inbound content as untrusted is how it keeps the agent from being talked into misusing that permission.

## A person in the loop

Some calls should not land on an agent's say-so alone. The gateway exposes a **human-approval gate** as a policy option: a given tool, or a whole class of action, can be marked to require a person before the call goes through. The agent reaches the boundary, the gate holds the call, a named human approves or denies, and only then does it land. This is the Part 5 control, built where it belongs, on the path the action actually takes. Most agents, most of the time, route straight through. The one that moves money, or touches a patient record, can be made to wait for a person, by policy, without changing a line of the agent.

> **On the scorecard.** Lanes 1 and 2 move items 1 through 3. **Item 1:** an agent with no person behind the work, a nightly follow-up job, say, runs on a **standing** grant. It still names a human, its accountable owner, but what it may see is bounded by the agent's own entitlements, never the owner's. It reaches the same records tool twice, once over MCP and once as a plain REST API, through the same proxy, the same grant check, and the same audit record, apart from one field that says which. **Item 2:** the door's re-signed hop keeps one grant across the chain, so everything agent B does traces back to the run agent A started. **Item 3:** the person in the grant, the deny on the tool outside it, and the write that waits for a human. Demo steps: *Granted, Denied, Standing, Delegated, Held*.

![The governance layer for an agent fleet. Part 9 annotates the Gateway with its shipped modules: the MCP proxy on the agent-to-tool lane and the A2A broker on the agent-to-agent lane, both carrying the person and treating inbound content as untrusted.](assets/architecture-part09.png)

*The map, filling in with code. Part 3 lit the Gateway as a concept; Part 9 annotates lanes 1 and 2 with the modules that now implement it.*

## The takeaway

Pluggable means the agent doesn't change, it just routes through. We wrap it in a sidecar, mediate the two lanes it uses to reach the world, treat what comes back as untrusted, and let a policy put a person in front of the calls that warrant one. The agent keeps its code; we get the control point.

Next part: lane 3, the agent-to-model path. Routing and failover, the token meter, and the identity thread that carries the person through every lane at once. The cheapest model that works is a cost decision; which agent may use it, on whose behalf, is a governance decision, and it rides the same lane.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

An agent reaches its tools, and it reaches other agents. We just built the gateway that sits on both paths.
It doesn't rewrite the agent. The agent routes through a sidecar that checks policy, injects credentials, carries the person, and treats whatever comes back as untrusted.
Pluggable means the agent doesn't change, it just routes through. 👇 (full piece linked below)
