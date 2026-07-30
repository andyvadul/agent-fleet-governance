# Part 1 Manifesto — UPDATED (a reviewer feedback applied · for comparison)

*Revision of [`part-01-manifesto.md`](part-01-manifesto.md) incorporating a reviewer's line-by-line review (see `[private notes]`). This is a side-by-side draft, not a replacement. Same format: LinkedIn **Article**, ~1,100 words, cover `assets/hero.png`, map teased not shown, tag #GovernableIntelligence.*

**What changed vs. the published Part 1:**
- **Distillation is now defined in plain language before it's used** (teacher → student, parameter counts), the reviewer's single biggest snag.
- **"Frontier performance" replaced** with "the leading models" throughout.
- **The 10–100x price gap** now says gap *between what and what*.
- **Cost attribution** spelled out (cheaper model lowers the bill but doesn't say *whose* bill).
- **"Portfolio" (of models) vs "fleet" (of agents)** distinguished on first use; fleet glossed.
- **"Fleet owners"** named as the ones who can't answer.
- **Paragraph-1 run-on** ("portfolio … is a matter of when, not if") split and qualified.
- **The migration-timeline line** unpacked (business stands up its own in a month, beats the planning cycle).
- **Allow-and-observe** stance (can't lock down a morphing agent) seeded in "They don't stay where we put them."
- **"Governance requires assembly"** (the reviewer's phrase) used as the closer; dropped the "quietly inherit" adverb tell.

---

**Kimi K3 solved our token bill. Our AI risk just moved up a layer.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
July 19, 2026

[Kimi K3](https://www.tomshardware.com/tech-industry/artificial-intelligence/moonshot-releases-2-8-trillion-parameter-kimi-k3) just topped a leading coding [benchmark](https://arena.ai/leaderboard/webdev) [at a fraction of the price](https://artificialanalysis.ai/models/kimi-k3) of the top commercial models, and it won't be the last. Every quarter another open model lands near 90% of the leading models' performance and closes most of the rest within months. This isn't a forecast. The migration is already in production: [Shopify](https://shopify.engineering/leveraging-multimodal-llms) fine-tunes small open models because commercial APIs are "prohibitively expensive" at its volume; [DoorDash](https://careersatdoordash.com/blog/unleashing-the-power-of-large-language-models-at-doordash-for-a-seamless-shopping-adventure/) distills large models into cheaper "student" models for online inference; [Apple](https://machinelearning.apple.com/research/apple-foundation-models-2025-updates) runs a distilled ~3-billion-parameter model on the device in our pocket. The arithmetic is the same in every boardroom: a 10-to-100x price gap between the leading commercial model and a cheap open one will not survive a single-digit capability gap. If our token bill (what we pay per unit of AI usage) is the problem, the market has already solved it for us.

A quick word on the mechanics, because the whole argument rests on them. **Distillation** is how a big model becomes a cheap one: a large "teacher" model trains a small "student" to do one narrow job well, so we run a two-billion-parameter model where we used to rent a two-hundred-billion one, at a fraction of the cost and without the generality we were never using. Do that across our workloads and we stop running one model and start running a **portfolio** of them: the leading models as teachers, hosted open models for general work, and small distilled students for the high-volume majority. For most enterprises that portfolio is a matter of when, not if.

That argument is right, as far as it goes. But it prices the *fuel only*. It says nothing about the *vehicle as a whole*.

And the vehicle is not something we still have to invent. The parts already ship, each from a different vendor and each in its own silo: model gateways, token metering, runtime monitoring, drift detection, agent-to-agent brokers. What nobody sells is the seam that joins them into one governed, end-to-end view of the estate. Governing a **fleet of agents** (the actors an enterprise deploys, the way it once ran a fleet of applications, not the models underneath them) is an integration problem, not a build problem.

## The second invoice

In production we don't ship just a model. We used to ship a model with the corresponding application. That has changed now to ship an **agent**: a model with tools enabled, some memory, a goal, and the leeway to act on its own. Cheaper models make an agent cheaper to *run*. They do nothing to make a fleet of agents safe to *operate*. That's the second invoice, and it never shows up on the cost slide.

"Operate" is the whole job, and three things separate an agent from a model call. It **acts**: it reaches into our systems of record, the EHR, the ticketing queue, the payment rail. It **composes**: it increasingly calls other agents, so a bad decision chains across actors instead of ending at one reply. And it **carries standing authority**: credentialed, onboarded, and offboarded like an employee, not spun up for a single request. A wrong sentence is embarrassing. A wrong action is an avoidable incident.

## The risk didn't drop. It moved up a layer.

Here's the part nobody puts on the cost slide: the portfolio doesn't remove AI risk. It adds a layer on top of the one we were already carrying. The model doesn't leave the picture. We still have to govern which model an agent runs on, how many tokens it burns, and on whose behalf, because the cheaper model lowers the bill without telling us *whose* bill it is. Every hop is metered by someone, and someone has to know which agent spent which model's tokens for which person. That is cost attribution, and a cheap model does not do it for us. What's *new* is everything wrapped around that model: the tools it can reach, the other agents it calls, the authority it holds. The moment a cheap distilled model sits inside an agent that can act on real data, the saving and the exposure end up several orders of magnitude apart: pennies of inference behind an actor that can move money, change a record, or email a patient.

Distillation sharpens the point. When we distill our own model, we inherit the model maker's job: the evals, the versioning, the drift detection, the incident response the original vendor used to carry for us. Wrap that model in an agent and we're answerable not just for what it says, but for what it's allowed to *do*. Cheap to run is not the same as easy to prove.

## We can't govern an invisible fleet

Before any of this is a policy question, it's an inventory question. Ask the people who own the fleet to list every agent running against their systems today, the tools each one can reach, and the models each one draws on, with a record of which teacher trained which student, and which version is live. The room goes quiet. An estate we can't enumerate or measure is one we can't govern, meter, or audit. The thing that has to be visible isn't a model sitting in a catalog somewhere; it's the agent, the tools it's allowed to touch, and the models underneath it, together, as one governed unit.

## They don't stay where we put them

Say we *can* see the fleet. Two problems remain, and they're the ones the tooling hasn't caught up to. First, agents don't hold still: one can call any port, write its own tools, and change its own runtime in the middle of a task. "Everything goes through the front door" was a fair assumption for APIs and an optimistic one for actors. We can't lock down a thing that improvises its own exits, and we can't forbid it either, or the business simply stops bringing it to us. So the job shifts from gate to observe: watch what an agent actually *does*, not just what it was cleared to do on the way in, and make it register what it has newly learned to do so the next agent inherits that knowledge. Second, it has to act as the person who set it in motion, touching and returning only what that specific human has the right to see. In a hospital that boundary is PHI; in a bank it's the account; everywhere it's the difference between a helpful agent and a data leak with initiative. Not the prompt's identity. The person's.

## Cost solved itself. Governance requires assembly.

None of this is an argument against the portfolio. It's an argument for assembling the layer that makes a fleet of agents safe to own, before the economics force the migration on a timeline we didn't choose. And they will force it: the moment a cheaper model clears the bar, a business unit can stand up its own version in a month and take it straight to the CFO, faster than any annual planning cycle can answer. The enterprise that wins in this new world isn't the one that swapped to cheaper models fastest. It's the one that could still say, when the CFO finally did the math, exactly which agents were running, what they could touch, which models they drew on, and what they did with them.

That layer is starting to exist in pieces, behind walls. Databricks just announced a gateway that routes, meters, and audits agent traffic; Anthropic, Kong, and every major cloud are building their own. But each one governs its own universe, and our agents typically don't live in one: they span Bedrock, Azure, Google, and the models we distilled internally. The open, portable layer that governs a fleet across all of them (and the parts no vendor has solved, like reining in an agent that writes its own tools or opens its own ports) is what's still open ground. The tooling is racing to the easy half; the design is still ahead of it where it's hard.

**Cheap intelligence is nearly solved. Governable intelligence is still open ground.**

Over the next twelve weeks I'm going to map that ground, one layer a week, and then build it in the open: a working, pluggable reference for an agent-fleet governance layer we can clip onto our own stack. The cost slide asks where the token bill is going. Here's the question for whoever owns the risk: when every workflow becomes an agent drawing on a shifting portfolio of models, who governs the agents, and can prove, to an auditor, what they did, on whose behalf, and with which model?

Next part: why the agent, not the model alone, is the unit we actually have to govern.

Quick gut check for anyone running agents in production: are you betting on one vendor's walled garden, or stitching governance across clouds yourself? Reply **"walled"** or **"stitching"** and one line on why. I'll answer every one, and it shapes what I build first.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

Kimi K3 beat the leading models on coding at a fraction of the price, and every board is doing the math.
But we don't deploy a model, we deploy an agent: a model wired to our tools, our data, and the authority to act.
Cheaper models made that agent cheap to run. They didn't make a fleet of them safe to operate. That layer is still open ground. 👇 (full piece linked below)
