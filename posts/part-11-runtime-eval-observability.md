# Part 11 (draft · long-form · BUILD): "Runtime eval and observability: watching the agent as it acts"

*Publish as a LinkedIn **Article** (long-form, ~800-1000 words), like Parts 1-3. **Feed image (the single portrait 4:5 image, legible on mobile): `assets/heropart11-mobile.png` (TODO).** In-article full map (tap to zoom): `assets/architecture-part11.png` (TODO: **Runtime Eval + Observability** annotated with the module names and the escalation / off-path arrows). Series tag: #GovernableIntelligence*

*🎬 **Explainer videos (to generate):** from this post, make two NotebookLM Audio Overviews, a **long deep-dive** (~10 min) and a **short recap** (~2-3 min). Review each for accuracy, wrap the mp3 with `heropart11.png` as an mp4, post as native LinkedIn video (or a YouTube upload), then paste the links into the 🎬 Watch callout below (replace the `NOTEBOOKLM_LONG_URL` / `NOTEBOOKLM_SHORT_URL` placeholders).*

---

![Governable Intelligence, Part 11: runtime eval and observability. The door check tells us what an agent was allowed to do; observability tells us what it did.](assets/heropart11-mobile.png)

**A door check governs what an agent may do. It can't govern what the agent invents once it's inside.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
*(draft — publish slot: 2026-09-30)*

> 🎬 **Prefer to watch?** NotebookLM explainer videos of this piece:
> **Deep dive** (~10 min): <!-- NOTEBOOKLM_LONG_URL -->_link coming_ &#183; **Quick recap** (~2-3 min): <!-- NOTEBOOKLM_SHORT_URL -->_link coming_

This is Part 11 of the Open Ground series. [Part 5](<!-- PART05_URL -->) argued that a cheap student model works right up until it reaches the edge of its competence, so we detect that edge in production and escalate to the teacher, logging every hand-back. [Part 6a](<!-- PART06A_URL -->) showed agents drifting off the path we drew for them: they improvise, so we watch what they actually did instead of trusting the door check to have covered it. [Part 6b](<!-- PART06B_URL -->) showed the sharper version, agents getting pushed off the path when the content they read carries an attack. Three arguments about runtime, one thing in common: we made the case for these controls, and we never built them. This part builds them.

## Two modules that watch the agent as it acts

Everything so far governs the agent before it moves. The registry says what exists. The gateway checks each call at the door. Both are necessary, and neither watches the agent once it is running. That is the job of these two modules. `eval/` decides, in real time, whether the model an agent is about to use is competent for this exact input. `observability/` records what the agent actually did and flags anything outside the paths we govern. One looks forward at the next step; the other looks back at every step taken.

### `eval/`: catch the edge before the agent acts on it

A cheap student model handles the easy majority of inputs well, then meets a case at the edge of what it was trained on and answers with the same confidence it brings to everything else. In a chatbot that is a wrong sentence. In an agent that acts, it is a wrong action.

So `eval/` runs the tripwire Part 4 promised, in two stages, and neither stage reads the answer. Before the student is called, an out-of-distribution check measures how far this input sits from the data the student was trained on — a distance, not a judgment. After the student answers, its self-reported confidence is calibrated against its own track record: when it said it was this sure, how often was it right. Neither stage makes a model call of its own; the module is a library of measurements riding inside the routing sidecar, in the hot path, cheap enough to run on every step. When either signal trips, the student's answer is discarded before anything acts on it, and the escalation policy takes over. Escalation-to-teacher means handing the step up from the cheap student model to the more capable, more expensive teacher model that trained it, the one we trust on the hard cases. Every hand-back is logged: when it happened, why, and which model overruled which. The evaluation runs continuously on live traffic, because the distribution we validated at launch is not the one we are serving three months later.

Two controls the concept parts promised get wired here as well. The human-approval hook — built into the tool lane in Part 9, connected here to the runtime signals — so a high-consequence step can require a person to sign off before it lands, which makes escalation agent-to-human and not only student-to-teacher. And a kill switch, a single control that halts one agent, or the whole fleet, the moment the signals say stop. Killing an agent does two things or it does nothing: its live grants are revoked, and its registry record leaves the grantable states, so it cannot simply request a fresh grant and continue. Every enforcement point polls the revocation list; the agent halts within seconds, and stays halted.

> [Code walkthrough: assess() scoring an input for confidence and out-of-distribution, then should_escalate() routing the step to the teacher or a human and writing the logged decision — TODO once src/eval/ + src/observability/ are implemented]

### `observability/`: record what the agent did, flag what it shouldn't have

A door check authorizes what an agent may do. It cannot govern what the agent invents once it is through, because an agent improvises: it can open a port nobody registered, write its own tool mid-task, or change its own runtime. So we watch.

`observability/` ships two things. An action audit, meaning a runtime record of what the agent actually did: every tool it called, every agent it invoked, every model it used, and on whose behalf. Actions, not just answers. And off-path detection, meaning we flag behavior outside the paths we govern, an agent hitting an unregistered port, writing a tool we never approved, reaching an exit the gateway never saw. The sharpest signal is also the simplest: a governed system of record logs every access that arrives without a grant, so the ungoverned call reports itself.

This is also where the adversary from Part 6b meets its defense. Injection and exfiltration detection watches for the tell of a hijacked agent, where exfiltration means private data leaving on an outbound channel it should never use, the agent quietly shipping records to somewhere it was talked into sending them. Memory-poisoning checks guard the agent's stored memory, because an attacker who plants false content there, called memory poisoning, gets it read back on a later run as trusted context and acted on. And these signals do not just sit in a log. They feed the incident-response loop Part 6a described: investigate what the agent did, contain it (revoke the token, pause the agent, trip the kill switch), then run a postmortem so the same path closes behind us.

> [Code walkthrough: record() writing an action-audit entry, then detect_off_path() raising an alert when an agent touches an exit nobody registered — TODO once src/eval/ + src/observability/ are implemented]

## The governance you can't buy

Everything up to here has a vendor selling a version of it. This part is the seam that stays open, because it depends on the one thing a product cannot ship for us: knowing what our agents are supposed to do, so we can tell when they don't. The confidence and out-of-distribution thresholds are ours to set. The paths that count as on-path are ours to define. Agents improvise, and a reference that watches them has to be as dynamic as the behavior it watches. That is why this module is worth building in the open rather than buying it closed.

> **On the scorecard.** This part finishes items 1 and 4 and supplies the proof. The kill switch is item 1's last check: revoke, and the agent halts within seconds and cannot mint a fresh grant. The **cost close-out** is item 4, and it is one more reader of the audit stream: spend by agent, person, cost center, model, and run, with agent B's spend rolled up under the run agent A started; what routing to the student saved against teacher prices; what the sidecar added in latency; the total reconciled against the provider's own usage report; and a chargeback file anyone can load. The proof is the rest: ungoverned acts surface as off-path findings, and the audit trail verifies end to end. Demo steps: *Edge, Caught, Killed, Costed*, and the verify half of *Proven*.

![The governance layer for an agent fleet. Part 11 lights up Runtime Eval and Observability: confidence and out-of-distribution checks that escalate to the teacher or a human, plus a runtime action audit and off-path detection that feed the incident-response loop.](assets/architecture-part11.png)

*One layer, revealed a piece at a time. Parts 5 and 6 made the case for runtime eval and observability; Part 11 builds them and annotates the map with the module names.*

## The takeaway

The door check tells us what an agent was allowed to do. Observability tells us what it did.

Next part: the finale. We assemble the five components into one pluggable layer we can clip onto an existing agent stack, and we open the repo. Cost was solved for us by the market. Governance, we build.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

We authorize an agent at the door: what it may touch, who it may call. Then it runs, and it improvises.
It can open a port nobody registered, write its own tool, or be talked into shipping our data out by the content it reads.
So we build the two modules a vendor can't sell us: runtime eval that catches the edge before the agent acts, and observability that records what it actually did. 👇 (full piece linked below)
