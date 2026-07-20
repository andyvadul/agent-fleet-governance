# Week 2 (ready to publish · long-form) — "The unit you govern is the agent, not the model"

*Publish as a LinkedIn **Article** (long-form, ~1,150 words). Cover image: `assets/architecture-week02.png` (Agent Fleet layer lit · STEP 1 OF 6). A short feed post (the teaser at the bottom) links to it. Series tag: #GovernableIntelligence*

---

**You deploy actors, not models — and no registry on the market can see them all.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
July 22, 2026

Last week's claim was that cost is solved but governance isn't, because you don't operate a model — you operate an agent, and a fleet of agents is a layer of risk no cost slide accounts for. That raises a question so basic it sounds naive: what, exactly, are you governing? Get the unit wrong and every control downstream is pointed at the wrong target.

Teams reach for the model. But the model was never the thing that acts.

## A model emits text. An agent takes action.

That one difference is the whole reason this is hard. Three things separate an agent from a model call:

It **acts** — reaching into your systems of record, the EHR, the ticketing queue, the payment rail, and *doing* things. A wrong sentence is embarrassing. A wrong action is an incident.

It **composes** — calling other agents (the emerging standard is agent-to-agent, A2A). Risk stops being one request and one reply; it chains across actors, each handing work to the next.

It **carries authority** — not a one-off API call but a standing identity: credentialed, onboarded and offboarded like an employee. It holds rights, and keeps them until someone takes them away.

Put those together and the object of governance is an **actor** — a thing that acts, delegates, and holds authority. The model is just the engine inside it.

## The first thing a fleet needs is a list of itself

Before governance is a policy question, it's an inventory question. Ask most enterprises to name every agent running against their systems today — the tools each one can reach, the models each one runs on, which teacher trained which student, which version is live — and the room goes quiet.

That single shift — from model to actor — resets what the list has to hold. Not a catalog of models on a shelf, but a **registry of actors**: every agent, the tools it's allowed to touch (increasingly Model Context Protocol servers — MCP), the models it runs on, and the lineage tying them together. Register everything, because an estate you can't enumerate is one you can't meter, secure, or audit.

And here's the catch that turns a simple inventory into the hard part: your actors don't live in one place. They span AWS, Azure, Google, Databricks, and the models you distilled in-house. A registry that sees only one of those governs a fraction of the fleet.

## The market is racing to build it — one walled garden at a time

The registry is, notably, the piece vendors *have* started shipping. That's the good news. The catch is that each one builds a registry for its own universe:

- **AWS — the AgentCore registry.** *Pro:* stand up an agent and register it in minutes, and it can point at targets outside AWS. *Con:* it's scoped per project account, so a fleet spread across many accounts ends up with many registries, not one — cross-account discovery isn't solved.
- **Databricks — a registry on Unity Catalog (with OntoRank, alongside the Unity AI Gateway).** *Pro:* it sits right next to the data and lineage your agents actually use, which is exactly where governance wants to be. *Con:* it's the newest of these and pulls the center of gravity toward the data platform — strong for data-centric agents, thinner for the productivity and integration agents living elsewhere.
- **Workato — a registry inside the integration platform.** *Pro:* it reaches systems of record you may not separately license and registers the MCP servers it proxies. *Con:* it's MCP-only and meters every hop — a toll-keeper, not a neutral system of record for the fleet.
- **Microsoft — an agent registry in Azure AI Foundry.** *Pro:* deep affinity with O365, Graph, and the Microsoft-native agents most enterprises already run. *Con:* it governs the Microsoft universe best and everyone else's by exception.
- **The open, standards-based tier — Docker's MCP catalog, Solo.io's agentregistry, IBM's ContextForge, Google's A2A agent registry.** *Pro:* portable, not tied to one cloud. *Con:* most of it registers *tools*, not *actors* — it sees the MCP servers an agent calls, not the agent, its models, and its lineage as one governed unit.

Line them up and the pattern is unmistakable. Every option is excellent inside its own universe and blind outside it. The build-side registry can't see the data platform; the data-side one can't see the productivity agents; the tool catalogs see servers but not actors. None of them is a **registry for all** — one record of every actor, its tools, its models, and its lineage that stays true whether the agent runs on Bedrock, Azure, Google, or your own distillate.

Underneath every one of them sits the same unanswered question: does the registry live where the apps are built, where the data lives, or in a neutral layer spanning both? Choose a vendor's and you inherit its walls. The portable answer — register once, and keep every cloud's registry in sync — is the part nobody sells yet. It's also the part this series is going to build.

## One distinction worth holding onto

Registering everything is not the same as showing everything. Registration is the governance baseline: you record every actor for audit and security, always. **Discoverability** is a separate, deliberately scoped decision — a broadly useful agent is surfaced for reuse; a narrow, single-team one stays registered but out of the shared catalog. Conflate the two and you either leak the whole estate or hide it from the people who'd reuse it.

## The takeaway

You don't register a model. You register an actor — the agent, every tool it can touch, and every model it runs on — and the fleet is only governable when that record spans every cloud it runs in.

Next week: why routing a task to a cheaper model *inside* one of those actors isn't a cost decision at all — it's a safety decision.

Quick gut check for anyone running agents today: if you had to produce one list of every agent in your org — its tools, its models, who it acts as — what system would you pull it from? Reply with the platform, or **"none yet."** I'm betting "none yet" wins.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

You don't deploy a model, you deploy an actor: an agent wired to your tools, your data, and the authority to act.
So the first thing a fleet needs isn't a model catalog — it's a registry of actors: every agent, the tools it can touch, the models it runs on.
Every cloud is racing to build one, each for its own walled garden. A registry for *all* of them is still open ground. 👇 (full piece linked below)
