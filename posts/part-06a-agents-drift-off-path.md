# Part 6a (draft · long-form): "Agents drift off the path you drew for them"

*Publish as a LinkedIn **Article** (long-form, ~900-1,100 words), like Parts 1-3. **Feed image (the single image you upload, portrait 4:5, legible on mobile): `assets/heropart6a-mobile.png`** (TODO: generate).* *In-article full map (tap to zoom): `assets/architecture-part06a.png` (TODO: cut — the columnar **Observability lit** frame). A short feed teaser (bottom) links to it. **Note: Part 6 is split into 6a (this post, drift) and 6b (the adversary / prompt injection).** Series tag: #GovernableIntelligence*

*🎬 **Explainer videos (to generate):** from this post, make two NotebookLM Audio Overviews, a **long deep-dive** (~10 min) and a **short recap** (~2-3 min). Review each for accuracy, wrap the mp3 with `heropart6a.png` as an mp4, post as native LinkedIn video (or a YouTube upload), then paste the links into the 🎬 Watch callout below (replace the `NOTEBOOKLM_LONG_URL` / `NOTEBOOKLM_SHORT_URL` placeholders).*

---

![The governance layer for an agent fleet. Part 6a lights up Observability: a runtime record of what each agent actually did, and detection when an agent drifts off the path we expected.](assets/heropart6a-mobile.png)

**We authorized what the agent may do. We never authorized what it invented.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
*(draft — publish slot: 2026-08-19)*

> 🎬 **Prefer to watch?** NotebookLM explainer videos of this piece:
> **Deep dive** (~10 min): <!-- NOTEBOOKLM_LONG_URL -->_link coming_ &#183; **Quick recap** (~2-3 min): <!-- NOTEBOOKLM_SHORT_URL -->_link coming_

This is Part 6a of the Open Ground series. [Part 5](<!-- PART05_URL -->) gave an agent a way to know its own limits: detect the edge of a cheap model's competence while it runs, using confidence and out-of-distribution checks, and escalate before it acts, handing the hard step back to the teacher model or to a human. That keeps an agent honest while it stays on the path we drew for it. [Part 3](https://www.linkedin.com/pulse/gateway-agent-has-carry-person-just-prompt-andy-vadul-nhofc/) put a gateway at the door of that path, checking policy before every call. This part is about the moment an agent steps off the path entirely.

## A door governs entry. An agent improvises after it walks through.

The gateway does real work. Before an agent calls a tool or another agent, it checks policy: is this actor allowed to touch this system, for this person, right now. Pass that check and the call goes through. That is authorization, and it answers one question well. What is this agent allowed to do.

It cannot answer the next question. An agent improvises. Handed a goal and some latitude, it can call a port nobody listed, write a small tool for itself in the middle of a task, or change its own runtime to get unstuck. None of that was in the policy it cleared at the door, because none of it existed yet when it cleared the door. A checkpoint authorizes a plan. An agent does not run a plan. It writes one as it goes.

This is the part of the problem the tooling has not caught up to: governing behavior that is dynamic, invented at runtime, and outside the tidy list of tools we registered. It is the open ground the rest of this series keeps circling.

## So we watch what it actually did

If we cannot authorize every action in advance, we record every action as it happens. Two pieces do that.

A **runtime action audit** is a running record of what an agent actually did while it ran: every call it made, every tool it reached, every system it touched, each one tied to the actor and the person it acted for. Not the policy it passed on the way in. The deed itself, after the fact, in order.

**Off-path detection** reads that record and flags the actions that fall outside the pattern we expect. The "path" is the set of moves we have seen an agent make to do its job: the tools it normally calls, the systems it normally touches, the shape of a normal run. Drift is a step off that path. A call it has never made, a port it has never used, a tool it invented mid-task. We do not need to have predicted the exact misstep. We need to notice that this run does not look like the runs we trust.

Together they turn improvisation from a blind spot into a signal. The agent is still free to invent. We are simply watching it invent.

## We allow and observe. We do not lock it down.

The tempting response to all of this is to clamp down: allow-list a fixed set of actions, deny everything else, and refuse anything the agent tries to invent. That kills the improvisation, and the improvisation is why we deployed an agent instead of a script.

It also backfires as governance. A fleet we lock down never enters the registry in the first place. Teams route around controls that stop their agents from working, and an agent that governance cannot see is worse than one it can. So the stance is allow-and-observe: let the agent act, record everything it does, and flag what drifts, rather than pre-approving a narrow list and blocking the rest. Governance sized to how agents and the enterprise actually behave is governance teams keep switched on.

That is a culture choice as much as a technical one, and it only holds if observing leads somewhere.

## Catching drift is half of it. We have to contain it.

A flag we cannot act on is a report we read after the damage is done. Detection without a next move is a better-documented incident.

So off-path detection has to reach for **containment**: the ability to stop, quarantine, or pull an agent's authority the moment we catch it off the path, not only log that it happened. Revoke the short-lived token the gateway minted. Pause the agent. Cut it off from the one tool it is misusing while the rest of the fleet keeps running. Containment is the distance between "we noticed" and "we stopped it."

Observability data feeds a loop, and containment is the turn that matters. **Watch** the runtime record. **Investigate** a flag to tell a real drift from a harmless new move. **Contain** the agent if the drift is real. Then run a **postmortem** to fold what we learned back into the path we expect next time. Watch, investigate, contain, postmortem: the same loop an on-call team runs for any incident, pointed at what an agent did rather than what a service did.

![The governance layer for an agent fleet. Part 6a lights the Observability box over the fleet: a runtime record of what every agent actually did, off-path detection when a run drifts, and a path to contain it. Boxes not yet lit stay silent.](assets/architecture-part06a.png)

*One layer, revealed a piece at a time. Part 5 lit Runtime Eval; Part 6a lights Observability, the runtime record of what agents actually do once they are past the door.*

## The takeaway

The door check tells us what an agent was allowed to do. Observability tells us what it did, and whether to allow it or contain it. A runtime action audit records the deed, off-path detection flags the drift, and containment lets us stop it, so a fleet we cannot fully predict stays a fleet we can govern.

Next part: agents do not only wander off the path on their own. Sometimes they get pushed. Part 6b is about what happens when the content an agent reads, a tool result, a retrieved document, a message from another agent, carries instructions meant to hijack it. Prompt injection, where the input is the attack.

Quick gut check for anyone running agents today: when one of our agents does something we never authorized, can we tell that it happened, and can we stop it before the next call lands? If you can log it but not contain it, that is the gap.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

An agent doesn't run the plan we approved. It writes one as it goes, calling a port nobody listed, writing its own tool mid-task.
A checkpoint at the door authorized what it may do. It can't govern what the agent invents after it walks through.
So we stop trying to pre-approve every move and start watching what each agent actually did, then contain the ones that drift. 👇 (full piece linked below)
