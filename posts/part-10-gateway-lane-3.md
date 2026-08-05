# Part 10 (draft · long-form · BUILD): "Lane 3: the model router that carries the person across all three"

*Publish as a LinkedIn **Article** (long-form, ~800-1000 words), like Parts 1-3. **Feed image (the single portrait 4:5 image you upload, legible on mobile): `assets/heropart10-mobile.png` (TODO).** In-article full map (tap to zoom): `assets/architecture-part10.png` (TODO: Models/LLMs + Costing & Policies annotated, the AI-LLM lane lit and the identity thread drawn through all three lanes). A short feed teaser (bottom) links to it. Series tag: #GovernableIntelligence*

*🎧 **Audio recaps (to generate):** from this post, make two NotebookLM Audio Overviews, a **long deep-dive** (~10 min) and a **short recap** (~2-3 min). Review each for accuracy, wrap the mp3 with `heropart10.png` as an mp4, post as native LinkedIn video (or a YouTube upload), then paste the links into the 🎧 Listen callout below (replace the `NOTEBOOKLM_LONG_URL` / `NOTEBOOKLM_SHORT_URL` placeholders).*

---

![Governable Intelligence, Part 10: the model router routes, meters, and carries the person through all three lanes](assets/heropart10-mobile.png)

**Every gateway routes the model and counts the tokens. Almost none of them can tell you on whose behalf.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
*(draft — publish slot: 2026-09-23)*

> 🎧 **Prefer to listen?** NotebookLM audio recaps of this piece:
> **Deep dive** (~10 min): <!-- NOTEBOOKLM_LONG_URL -->_link coming_ &#183; **Quick recap** (~2-3 min): <!-- NOTEBOOKLM_SHORT_URL -->_link coming_

This is Part 10 of the Open Ground series. [Part 3](https://www.linkedin.com/pulse/gateway-agent-has-carry-person-just-prompt-andy-vadul-nhofc/) drew the gateway: an agent has more than one way out, and every path it takes, to a tool, to another agent, to a model, should route through one mediated conduit that injects credentials, enforces policy, and audits the deed, all while carrying the initiating person's identity end-to-end. Its hardest claim was the one no product on the market has closed: carry the person, unbroken, even when one agent hands work to another. [Part 4](<!-- PART04_URL -->) took the third path, agent to model, and showed that routing a task down to a cheaper model inside an agent that acts is a safety decision as much as a cost one, because safe-on-the-teacher is not safe-on-the-student.

Parts 8 and 9 built the first pieces: the registry, then the tool and agent lanes. This part builds the third lane, and the thread that runs through all three.

## What lane 3 ships

The third lane mediates an agent calling a model. At its center is a **model router**: a component that takes each request and sends it to the right model in our portfolio, a frontier model for the hard cases, a cheaper distilled model for the routine majority, instead of hard-wiring one model into the agent. When the chosen model is slow, rate-limited, or down, the router does **failover**: it retries the same request against a fallback model so the call still returns an answer rather than an error.

Every call the router handles, it counts. **Token metering** records how many tokens, the units a model reads and writes and the units it bills on, each call consumed. **Cost attribution** ties that spend back to the agent that spent it, so the bill reads per agent instead of as one undifferentiated total. This is the number the whole cost argument turns on. Without it, "cheap models solved cost" is a claim we cannot check.

## The thread nobody sells

Routing and metering are the mature half. Every serious gateway, open or commercial, does them. The seam none of them has closed is the one Part 3 named: carrying the initiating person through every hop.

So the piece we build here is **identity-propagation middleware**: a layer that attaches the initiating person to the request and keeps them attached through every lane the request travels. The pattern has a name in identity systems, **on-behalf-of** (OBO): the agent does not act as itself, it acts on behalf of the human who set it in motion, and the token it carries says so. Vaulting the provider's secret, so the agent never holds the raw key, is solved everywhere. Carrying the person is not.

The hard case, the same one Part 3 flagged, is the agent-to-agent (A2A) hop. When agent A calls agent B, the identity on the work B does has to be the person's, not agent A's. That is delegation without impersonation: B acts for the same human, and the audit trail names that human at every link. No commercial or open gateway has closed this end to end. It is the reference gateway's reason to exist, and this middleware is where Part 3's hardest claim, carry the person unbroken, stops being a claim and becomes code.

> [Code walkthrough: the on-behalf-of token threaded from the initiating user through a lane-3 model call and then across an A2A hop, so agent B's inference runs under the person's identity rather than agent A's — TODO once src/gateway/ai-llm/ is implemented]

## Meter the value, not only the spend

Cost attribution answers what an agent spent. It does not answer whether the spend was worth it. A cheap agent that returns wrong answers is expensive; an agent that costs more but closes real work is a bargain. So the lane meters both sides: the spend on one axis, and a signal of value returned on the other, a resolved ticket, an accepted draft, a completed transaction, attributed to the same agent. Reading them together is how we tell a frugal agent from a merely cheap one.

## What the person may see bounds what the agent returns

The identity thread earns its keep a second time here. Once the initiating person travels with the request, the gateway can enforce **data scoping**: the agent may only return what that person is entitled to see. If the human cannot see a record, neither can the agent acting for them, whichever model answered or whichever tool it reached. Data governance rides the lane that already carries identity, so we do not stand up a second system to answer "was this person allowed to see this."

> [Code walkthrough: data-scoping middleware reading the initiating person's entitlements off the identity thread and filtering a model or tool response down to what that person may see — TODO once src/gateway/ai-llm/ is implemented]

![The governance layer for an agent fleet. Part 10 lights and annotates Models/LLMs and Costing & Policies: the AI-LLM lane routes, fails over, and meters, and the identity thread runs through all three lanes.](assets/architecture-part10.png)

*One layer, built a piece at a time. Part 9 shipped the tool and agent lanes; Part 10 ships the model lane, the metering that Costing & Policies reads, and the identity thread that runs through all three lanes.*

## The takeaway

Routing, failover, metering, and cost attribution are the lane's visible work, and every gateway does them. The thread underneath, the person carried unbroken across all three lanes, is the work no one has finished, and it is what turns a router into governance. The cheapest model that works is a cost decision. Which agent may use it, on whose behalf, is a governance decision, same lane.

Next part: the cheap model is fine until it reaches the edge of its competence. We build the runtime that catches that edge in production, escalates back to the teacher, and watches what the agent actually did once it acts.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

Every gateway routes the model, fails over when it stalls, and meters the tokens. That half is solved.
The half none of them ships: carrying the person who started the work through every hop, even when one agent hands off to another, so the second agent acts for that human and the log proves it.
The cheapest model that works is a cost call. On whose behalf it runs is a governance call, same lane. 👇 (full piece linked below)
