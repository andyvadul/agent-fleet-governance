# Part 5 (posted 2026-08-20 · long-form): "A cheap model is fine until it isn't: confidence, out-of-distribution, and escalation"

*Live: https://www.linkedin.com/pulse/cheap-model-fine-until-isnt-confidence-escalation-andy-vadul-mt3sc/*

*Publish as a LinkedIn **Article** (long-form, ~900–1,100 words), like Parts 1–3. **Article cover / lead image: `assets/heropart5.png`** (landscape 1200×627 — portrait covers crop badly on publish, so the landscape hero leads the article and doubles as the link-preview card and audio wrap). **Feed image for the teaser post: `assets/heropart5-mobile.png`** (portrait 4:5, rendered at 2×). In-article full map (tap to zoom): `assets/architecture-part05.png` — the columnar frame with **Runtime Eval lit** (two signals · three ways back). Series tag: #GovernableIntelligence*

*🎬 **Explainer videos (done):** two NotebookLM overviews, wrapped with `heropart5.png` as mp4 and uploaded — a **long deep-dive** (~7 min) and a **short recap** (~1 min). Links are live in the 🎬 Watch callout below and recorded in [`assets/VideoLinks/`](assets/VideoLinks/README.md).*

---

![Governable Intelligence, Part 5: a cheap model is fine until it reaches the edge of its competence, and it won't tell us when. The check reads two signals on the live request and hands the step back to the teacher, to a human, or to a stop.](assets/heropart5.png)

**A cheap model is fine right up until the moment it isn't, and it will not tell us when that moment has come.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
August 20, 2026

> 🎬 **Prefer to watch?** NotebookLM explainer videos of this piece:
> **Deep dive** (~7 min): https://youtu.be/t7SmlqhZZmo &#183; **Quick recap** (~1 min): https://youtube.com/shorts/kIzeWun8hT8

This is Part 5 of the Governable Intelligence series. [Part 1](https://www.linkedin.com/pulse/kimi-k3-solved-your-token-bill-ai-risk-just-moved-up-layer-andy-vadul-m70yc/) held that cheap models solved cost and pushed the risk up a layer: we deploy agents, not models. [Part 2](https://www.linkedin.com/pulse/copy-unit-we-govern-agent-model-andy-vadul-cxylc/) named the first primitive, a registry of the actors we run. [Part 3](https://www.linkedin.com/pulse/gateway-agent-has-carry-person-just-prompt-andy-vadul-nhofc/) put a gateway on the paths an agent takes to its tools and to other agents, carrying the person end to end. [Part 4](https://www.linkedin.com/pulse/routing-model-inside-agent-safety-decision-andy-vadul-vvqee/) turned to the model inside the agent: routing a task down from an expensive frontier model to a cheap one is a safety decision, not a cost one, because safe on the big model is not the same as safe on the small one. And if we trained that small model ourselves, its provenance (which model taught it, on what data, which version is live) becomes a compliance artifact, something we have to be able to show an auditor, not just a line in a log.

Part 4 ended on a recommendation: build escalation discipline into the path. This part is about how we do that in production, and where the escalation actually goes.

## The words, in plain terms

Two models sit behind most of this. A big, expensive, capable one we will call the **teacher**. And a small, cheap one, the **student**, trained to imitate the teacher on a narrow band of work. That training-down, teaching a small model to copy a big one so we can run the small one for a fraction of the price, is **distillation**. The student handles the routine majority beautifully. The teacher waits for the hard cases.

The trouble fits in one sentence: the student fails at the edge of what it was trained on, and it fails without warning. A model does not raise its hand and say "this one is beyond me." Models are confident as heck. They answer every input in the same confident tone, whether the input sits in the dead center of their training or far outside it. In a chatbot that produces a wrong sentence. In an agent, a model wired to tools and the authority to act, it produces a wrong action against a real system.

So the whole job of this part is to make that edge visible in time to do something about it.

## Two signals that the edge is near

We do not get a clean alarm, but we get two useful signals.

The first is **confidence**: a number the model can report for how sure it is of its own answer. Useful, with a catch worth stating plainly. A model can be confidently wrong, certain of a bad answer, so raw confidence has to be calibrated, checked against how often that level of confidence was actually right in the past, before we trust it as a gate.

The second is **out-of-distribution detection**, and the phrase deserves unpacking. The data a model learned from covers a certain range of inputs: its distribution. An input is **out-of-distribution** when it looks unlike anything in that range, a case or a phrasing or a combination the student model never really saw. That is exactly where the student model is weakest, so an input that scores as far outside the training range is a flag to stop trusting the cheap answer, however confident the model sounds.

Neither signal is perfect. Together, how sure the model is plus how far the input sits from its training, they give the calling agent/application a runtime read on whether this step is inside the student's competence or past its edge.

## Hand the hard step back to the teacher

When the signals say we are past the edge, the move is simple to state: hand that one step back to the teacher, in real time, and record that we did.

Three things have to be true for this to count as governance rather than a good intention:

- the agent/application detects the edge on the live request, not in a report next quarter;
- it routes that single step up to the teacher and takes the teacher's answer for it;
- it logs the handoff, so there is a record of when the cheap model was overruled and why.

That log is not busywork. It is the same provenance thread Part 4 called a compliance artifact: it lets us show, later, that on the case that mattered the agent did not act on the cheap model's guess.

## Evaluate in production, not at launch

Here is the habit this part is trying to break. Most evaluation happens once, at launch, against a benchmark, a saved set of test cases, and the model is declared good and shipped. But the world moves. The mix of inputs we validated in March is not the mix we serve in September: new products, new phrasings, a patient population that shifted, an attacker probing for soft spots. The student did not change, but the traffic did, and more of it now lands past the edge.

So the evaluation has to run on live traffic, continuously, watching the real distribution of what the fleet is being asked to do. The confidence and out-of-distribution checks above are that evaluation, running in production, not a one-time gate at the door. We grade the student on this week's exam, not the one it passed at launch.

## The teacher is not the only place to escalate

Handing back to the teacher covers the case where a smarter model would get it right. Two cases it does not cover.

Some steps are too consequential for any model to take on its own: moving money, changing a dose, deleting a record. For those we escalate to a person rather than a bigger model. A **human-in-the-loop** gate pauses the agent at that step and waits for a human to approve before the action lands. The trigger is not the model's confidence, it is the cost of being wrong.

And some agents go wrong in a way no per-step check catches: a loop that will not end, a run drifting somewhere it should not, a whole fleet misbehaving at once after a bad model push. For that we need a plain **kill switch**: one control that halts a single agent, or every agent at once, and leaves them stopped. It is unglamorous, and it is the control we will most want on the worst day. An autonomous fleet without an off switch is not something we can honestly say we govern.

![The governance layer for an agent fleet. Part 5 lights up Runtime Eval: confidence and out-of-distribution checks on live traffic, escalation to the teacher, to a human, or to a stop, each decision logged.](assets/architecture-part05.png)

*One layer, revealed a piece at a time. Part 2 lit the Registry, Part 3 the Gateway, Part 4 the Models the agents draw on; Part 5 lights Runtime Eval, the check that runs on live traffic and decides when to hand a step back.*

## The takeaway

A cheap model earns its place on the routine majority and gives it back at the edge, without announcing the handover. So we watch for that edge on live traffic, using confidence and out-of-distribution signals, and when we reach it we escalate: to the teacher when a smarter model is the fix, to a human when the step is too consequential to automate, and to a stop when the agent has gone wrong. Evaluate in production, not at launch, and know when to hand back to the teacher.

Next part: escalation assumes we notice. But an agent can wander off the path we drew for it, call a port we never mapped, write its own tool, change its own runtime mid-task. The check at the door tells us what an agent was cleared to do. Next we watch what it actually did, and why the two drift apart.

So, one question for anyone running a cheap model in production today: the moment it goes past its edge on a live request, what catches it? If you can't name the teacher, a person, or a stop, that is the work still to do.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

A cheap model handles the routine majority beautifully, then hits a case past its training and answers just as confidently, and just as wrongly.
It will not tell us when it crossed that edge, so we watch live traffic for the signs, and when they show we hand the step back: to the frontier teacher, to a human, or to a stop.
Evaluate in production, not at launch. And keep an off switch for the day an agent runs away. 👇 (full piece linked below)
