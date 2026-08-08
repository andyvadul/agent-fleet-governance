# Part 4 (posted 2026-08-08 · long-form): "Routing a model inside an agent is a safety decision"

*Live: https://www.linkedin.com/pulse/routing-model-inside-agent-safety-decision-andy-vadul-vvqee/*

*Publish as a LinkedIn **Article** (long-form, ~1,100 words), like Parts 1–3. **Feed image (the single portrait 4:5 image you upload, legible on mobile): `assets/heropart4-mobile.png`.** Landscape hero (link preview / audio wrap): `assets/heropart4.png`. In-article full map (tap to zoom): `assets/architecture-part04.png` — **Models/LLMs lit** (teacher + student, escalation at the edge), Registry ✓ Part 2 and Gateway ✓ Part 3 marked done, Runtime Eval teased "lights up next part" (PART 4 OF 12). Series tag: #GovernableIntelligence*

*🎧 **Audio recaps (to generate):** from this post, make two NotebookLM Audio Overviews, a **long deep-dive** (~10 min) and a **short recap** (~2-3 min). Review each for accuracy, wrap the mp3 with `heropart4.png` as an mp4, post as native LinkedIn video (or a YouTube upload), then paste the links into the 🎧 Listen callout below (replace the `NOTEBOOKLM_LONG_URL` / `NOTEBOOKLM_SHORT_URL` placeholders).*

---

![Governable Intelligence, Part 4: routing a task to a cheaper model inside an agent is a safety decision, not a cost one](assets/heropart4-mobile.png)

**Routing a task to a cheaper model inside an agent is a safety decision, and nobody voted on it.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
August 8, 2026

> 🎧 **Prefer to listen?** NotebookLM audio recaps of this piece:
> **Deep dive** (~10 min): <!-- NOTEBOOKLM_LONG_URL -->_link coming_ &#183; **Quick recap** (~2-3 min): <!-- NOTEBOOKLM_SHORT_URL -->_link coming_

This is Part 4 of the Open Ground series. [Part 1](https://www.linkedin.com/pulse/kimi-k3-solved-your-token-bill-ai-risk-just-moved-up-layer-andy-vadul-m70yc/) held that cheap models solved cost and pushed the risk up a layer: we deploy agents, not models. [Part 2](https://www.linkedin.com/pulse/copy-unit-we-govern-agent-model-andy-vadul-cxylc/) named the first primitive, a registry of the actors we run. [Part 3](https://www.linkedin.com/pulse/gateway-agent-has-carry-person-just-prompt-andy-vadul-nhofc/) put a gateway on the paths an agent takes to its tools and to other agents, carrying the person end to end. This part turns inward, to the third path: the one from the agent to the models it draws on.

The model-portfolio playbook has one rule: send each task to the cheapest model that can handle it. Frontier for the hard stuff, a distilled 7B for the routine majority. Inside a chatbot, that rule is pure upside.

Inside an agent that *acts*, the same rule quietly becomes a safety policy, and nobody voted on it.

## The words, in plain terms

Two words of jargon first, defined plainly. **Distillation** trains a small, cheap model, the **student**, to imitate a big, expensive one, the **teacher**. The student is a compressed copy: faithful on the common cases, thinner at the rare ones. Run that across our workloads and we stop running one model and start running a portfolio: teachers for the hard cases, students for the high-volume majority, and a **router** in between deciding, task by task, which one answers. The router is not a new box on the map. Part 3 gave the agent three governed paths out: to its tools, to other agents, and to its models. The router works that third path, which makes it part of the gateway; exactly which part, this piece will pin down.

## The rule that becomes a policy

Here's the mechanism. An agent doesn't just read the model's output; it acts on it. So the router that drops a task from the frontier teacher down to a distilled student mid-workflow isn't making a cost decision. It's making a safety decision, because safe-on-the-teacher is not safe-on-the-student.

Small models fail at the edges of their training distribution. That's a footnote in a cost deck. In an acting agent it's the whole risk, because the edges are exactly where damage happens: the rare presentation, the atypical patient, the input nobody fine-tuned for. The cheap model handles the easy 80% beautifully and then, on the case that actually mattered, acts confidently and wrongly.

Which means model routing and agent behavior are not two problems. They're the same governance event. You cannot optimize the routing in a cost meeting and assume the safety holds somewhere else.

What that demands is escalation discipline, built into the path:

- the agent detects it has reached the edge of the student's competence: confidence signals, out-of-distribution checks;
- it routes that step up to the teacher, in real time;
- and it logs the decision, so there's a record of when and why the cheap model was overruled.

## How smart does the check have to be?

Stop at that first bullet, because it hides the objection this whole design has to survive: if the agent can tell the student's answer is bad, doesn't the agent need to be as smart as the teacher? And if it were, why run the student at all? If detection cost teacher-level intelligence, we'd be paying teacher prices on every request just to decide when to call the teacher, and the portfolio's economics would collapse on the spot.

It doesn't, and here is why. The check never judges the answer. Judging the answer, deciding "is this right," genuinely does take teacher-level intelligence, because you have to know the right answer to know this one isn't it. The check judges the *input*: is this a case the student should be trusted on at all? That is a statistical question, not a judgment call, and it decomposes into two measurements that require no competence in the task itself. How confident does the student report it is, and how often was that level of confidence actually right in the past? That's a lookup against a track record. How far does this input sit from the data the student was trained on? That's a distance measurement. The escalation check is a **tripwire, not a judge**. The intelligence stays in the teacher; the agent carries only the trigger, cheap enough to run on every step.

And notice what that means for the router carrying the check: nothing in it is intelligent either. Its policy is a rule set; its check is two measurements. That is by design, not by poverty. A router smart enough to judge answers would be one more model in the estate, with evals, drift, and versions of its own to govern. The layer governs intelligence precisely by not carrying any.

One failure sits past the tripwire's reach, and it's worth naming honestly. The student confidently wrong on an input that looks routine: in distribution, calibrated, fluent, and wrong. No input-side statistic catches that one, which is why some steps have to escalate on the cost of being wrong rather than on any signal at all. The next part takes that up.

## One decision, two planes

Where does the discipline run? Borrow the split network engineers live by. A network runs as two planes. The **control plane** decides the rules: which routes exist, who may talk to whom. It sits centrally, is consulted when the rules change, and touches no traffic. The **data plane** moves the actual packets, under those rules, at full speed, on every hop. Decide in one place; enforce everywhere. That split is why the internet can be both governed and fast, and it maps onto our lane exactly.

And both planes belong to the gateway. Part 3 drew the gateway as a door; the fuller picture is a two-plane system. The gateway's control plane is that door: it sets the escalation **policy** (which tiers an agent may use, who may escalate, on whose behalf) once, off the hot path, exactly as Part 3 promised. The gateway's data plane is the router we met at the top of this piece, running at the agent's side: it makes the task-by-task choice and executes the escalation **act** (the confidence check, the hand-up to the teacher) in the hot path, under the policy the control plane set, and reports every decision back up. The router is still the gateway, just its distributed half, enforcing at the edge what the door decided centrally. And that is why the piece keeps its own name: Part 3's promise, the gateway stays off the hot path, is the door's promise, and the router is the half built to live in the hot path. Call both of them "the gateway" and the promise reads as broken; name the halves, and it reads as kept. That placement also squares the earlier bullets. "The agent detects, escalates, logs" is true at the fleet's zoom: Part 2 made the agent the unit we govern, and the unit escalates. Zoom in, and the piece doing it is the router, deployed as a **sidecar**: a helper process that rides in the agent's own deployment and shares its lifecycle, clipped on rather than built in. The agent's code never changes; the gateway owns and versions what was clipped on. That ownership is what makes the escalation log trustworthy, because the record of the cheap model being overruled is written by gateway code the agent can neither edit nor forget. And it makes the router the most reusable piece of the layer: built once, the same sidecar clips onto any agent in the fleet, whichever framework it came from. That build is Part 10. One safety decision, one gateway: governed in one plane, executed in the other.

And the evaluation that decides "can the student handle this" has to run in production, on live traffic, not once, at launch, on a benchmark. A distribution we validated in March is not the distribution we're serving in September. That habit, evaluate in production, not at launch, is the whole of the next part.

Most organizations have built the routing. Almost none have built the escalation. Until they do, a fleet of agents is only ever as safe as its cheapest routing decision.

## The second bill: proof

And if we distilled the student ourselves, there's a second bill: proof. We own its lineage now: which teacher, which training run, which evals, which version acted on which case. That's the record the assurance frameworks, NIST AI RMF, the EU AI Act, ISO 42001, expect us to produce. Provenance isn't a log we keep; it's a compliance artifact, the evidence an auditor asks for on the day it matters.

![The governance layer for an agent fleet. Part 4 lights up Models/LLMs: the frontier teacher and the distilled student, with escalation at the edge of the student's competence.](assets/architecture-part04.png)

*One layer, revealed a piece at a time. Part 2 lit the Registry, Part 3 the Gateway; Part 4 lights the Models the agents draw on, teacher and student, with the escalation path between them. Runtime Eval, the check that watches live traffic, lights up next part.*

## The takeaway

Model routing and agent behavior are the same governance event. And cheap to run is not the same as easy to prove.

Next part: the cheap student model is fine until it reaches the edge of its competence. How do you catch that in production, and hand back to the teacher before it acts?

One question for anyone running a model portfolio under an agent today: who signed off on the router's cheapest-model rule as a safety policy, and would they recognize it described that way?

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

The model-portfolio rule, "route each task to the cheapest model that works," is pure upside in a chatbot.
Inside an agent that acts, it quietly becomes a safety policy: the router dropping from teacher to a cheap student mid-task is a safety decision, not a cost one.
And the check that catches the edge is a tripwire, not a judge: it never needs the teacher's intelligence, only the trigger. 👇 (full piece linked below)
