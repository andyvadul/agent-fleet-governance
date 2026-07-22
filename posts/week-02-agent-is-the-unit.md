# Week 2 (ready to publish · long-form): "The unit we govern is the agent, not the model"

*Publish as a LinkedIn **Article** (long-form, ~1,100 words). **Feed image (the single image you upload — portrait 4:5, legible on mobile): `assets/heroweek2-mobile.png`.** Article cover (landscape): `assets/heroweek2.png`. In-article full map (tap to zoom): `assets/architecture-week02.png`. A short feed post (the teaser at the bottom) links to it. Series tag: #GovernableIntelligence*

---

![Governable Intelligence — Part 2: we register an actor, not a model](assets/heroweek2-mobile.png)

**We deploy actors, not AI models.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
July 22, 2026

> 🎧 **Short on time? Watch or listen instead.** A short video overview of this piece, for the commute: [▶ Watch](VIDEO_LINK_TK) · *NotebookLM video overview — replace `VIDEO_LINK_TK` with the LinkedIn video-post URL (after you upload it) or a YouTube link.*

Last post's claim was that cost is solved but governance isn't, because we don't operate a model, we operate an agent, and a fleet of agents is a layer of risk no cost slide accounts for. That raises a question so basic it sounds naive: what, exactly, are we governing? Get the unit wrong and every control downstream is pointed at the wrong target.

Teams reach for the model. But the model was never the thing that acts.

## A model emits text. An agent takes action.

That one difference is the whole reason this is hard. Three things separate an agent from a model call:

It **acts**, reaching into our systems of record — the CRM, the ERP, the EHR, the payment rail — and *doing* things. A wrong sentence is embarrassing. A wrong action is an incident.

It **composes**, calling other agents (the emerging standard is agent-to-agent, A2A). Risk stops being one request and one reply; it chains across actors, each handing work to the next.

It **carries authority**: not a one-off API call but a standing identity, credentialed, onboarded and offboarded like an employee. It holds rights, and keeps them until someone takes them away.

Put those together and the object of governance is an **actor**: a thing that acts, delegates, and holds authority. The model is just the engine inside it.

## The first thing a fleet needs is a list of itself

Before governance is a policy question, it's an inventory question. Ask most enterprises to name every agent running against their systems today, the tools each one can reach, the models each one runs on, which teacher trained which student, which version is live, and the room goes quiet.

That single shift, from model to actor, resets what the list has to hold, because "register everything" isn't one list. It's **three, bound by lineage**:

- **Agents** are what acts. This is the "agent registry" everyone means.
- **Tools / MCP servers** are what an agent is allowed to reach and do.
- **Models** register because provenance is a compliance artifact: which model, which version, distilled from which teacher, powering which agents. A model we rent (a frontier API) we register by version and use; a model we distilled ourselves we register with full lineage, because we're its manufacturer.

Register all three, because an estate we can't enumerate is one we can't meter, secure, or audit. And miss any one and the record lies: an agent registry that names the agent but not the model under it can't answer the only question that matters after a model fails an eval or gets pulled: *which of our actors were running on it?*

![The governance layer for an agent fleet — Part 2 lights up the Registry over the fleet it governs: every agent, tool, and model registered and joined by lineage. The rest of the layer fills in part by part.](assets/architecture-week02.png)

*One layer, revealed a piece at a time. Part 2 lights the Registry over the fleet it governs; each following part lights the next box.*

And here's the catch that turns a simple inventory into the hard part: our actors don't live in one place. They span AWS, Azure, Google, Databricks, and the models we distilled in-house. A registry that sees only one of those governs a fraction of the fleet.

## The market is racing to build it, one registry at a time

The registry is, notably, the piece vendors *have* started shipping. But watch what they ship: **a registry per class, and a registry per cloud.**

**Agent registries** — the newest class, and the most contested:

| Registry | Pro | Con |
|---|---|---|
| [**AWS Agent Registry**](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/registry.html) (Bedrock AgentCore, preview) | Catalogs agents, tools, and MCP servers; approval workflows and audit built in | Still preview; walled to AWS |
| [**Microsoft Agent 365**](https://www.microsoft.com/en-us/microsoft-agent-365) (GA) | *Syncs* agents across Bedrock, Vertex, Salesforce, and Databricks into one registry, so cross-cloud sync already ships | One-way sync, into Microsoft's control plane, on Microsoft's license |
| [**AGNTCY Agent Directory**](https://agntcy.org) (Linux Foundation) | Open, forkable, neutral; DNS-like discovery on the shared OASF schema | Young; thinner enterprise tooling around it |
| *Other contenders* | Salesforce Agentforce, ServiceNow, Workato, and each cloud's own list | Same pattern: capable, but walled to their own estate |

**Tool (MCP) registries** — the one class with a real neutral standard already:

| Registry | Pro | Con |
|---|---|---|
| [**Official MCP Registry**](https://registry.modelcontextprotocol.io/) (Anthropic, GitHub, Microsoft) | Vendor-neutral standard with an OpenAPI spec; run it privately to expose only vetted servers | An index and spec, not a full control plane; still in preview |
| [**Docker MCP Catalog**](https://www.docker.com/products/mcp-catalog-and-toolkit/) | Signed and SBOM'd, so supply-chain provenance is built in | Centered on Docker's ecosystem |
| [**Databricks MCP Services**](https://docs.databricks.com/aws/en/generative-ai/mcp/managed-mcp) | Wired into Unity Catalog governance and access control | Walled to Databricks |
| *Other contenders* | Each cloud's own MCP list | Locked to a single provider |

**Model registries** — the oldest and most mature of the three:

| Registry | Pro | Con |
|---|---|---|
| [**MLflow**](https://mlflow.org) | The de-facto open standard; portable across stacks | Model-centric; doesn't know which agents run on a model |
| [**Databricks Unity Catalog**](https://www.databricks.com/product/unity-catalog) | Access control, audit, and true model lineage (which data and experiments produced each version) | Walled to Databricks; still answers about models, not actors |
| [**SageMaker**](https://aws.amazon.com/sagemaker/) · [**Vertex AI**](https://cloud.google.com/vertex-ai) · [**Azure ML**](https://azure.microsoft.com/en-us/products/machine-learning) | Production-grade, bundled with each cloud | Each walled to its own cloud |
| [**Hugging Face**](https://huggingface.co) | Portable and content-addressed, with git-hash lineage | Public-first; model-centric |
| *Other contenders* | Vendor MLOps suites and homegrown stores | Rich on models, blind to agents |

> **Plain-list version — for the LinkedIn paste** (LinkedIn Articles don't render tables or Markdown links; bare URLs auto-link there). Use this *or* the tables above, not both.
>
> **Agent registries** (the newest class, and the most contested):
> - **AWS Agent Registry** (Bedrock AgentCore, preview): catalogs agents, tools & MCP servers with approval workflows and audit — but still preview and walled to AWS. https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/registry.html
> - **Microsoft Agent 365** (GA): syncs agents across Bedrock, Vertex, Salesforce & Databricks into one registry, so cross-cloud sync ships — but one-way, into Microsoft's control plane, on Microsoft's license. https://www.microsoft.com/en-us/microsoft-agent-365
> - **AGNTCY Agent Directory** (Linux Foundation): open, forkable, neutral, DNS-like discovery on the shared OASF schema — but young, with thinner enterprise tooling. https://agntcy.org
> - Other contenders: Salesforce Agentforce, ServiceNow, Workato, each cloud's own list — capable, but walled to their own estate.
>
> **Tool (MCP) registries** (the one class with a real neutral standard already):
> - **Official MCP Registry** (Anthropic, GitHub, Microsoft): vendor-neutral standard with an OpenAPI spec, run privately to expose only vetted servers — but an index/spec, not a full control plane, still in preview. https://registry.modelcontextprotocol.io/
> - **Docker MCP Catalog**: signed and SBOM'd, supply-chain provenance built in — but centered on Docker's ecosystem. https://www.docker.com/products/mcp-catalog-and-toolkit/
> - **Databricks MCP Services**: wired into Unity Catalog governance and access control — but walled to Databricks. https://docs.databricks.com/aws/en/generative-ai/mcp/managed-mcp
> - Other contenders: each cloud's own MCP list — locked to a single provider.
>
> **Model registries** (the oldest and most mature of the three):
> - **MLflow**: the de-facto open standard, portable across stacks — but model-centric, doesn't know which agents run on a model. https://mlflow.org
> - **Databricks Unity Catalog**: access control, audit, true model lineage — but walled to Databricks, still answers about models not actors. https://www.databricks.com/product/unity-catalog
> - **SageMaker / Vertex AI / Azure ML**: production-grade, bundled with each cloud — but each walled to its own cloud. https://aws.amazon.com/sagemaker/ · https://cloud.google.com/vertex-ai · https://azure.microsoft.com/en-us/products/machine-learning
> - **Hugging Face**: portable, content-addressed, git-hash lineage — but public-first and model-centric. https://huggingface.co
> - Other contenders: vendor MLOps suites and homegrown stores — rich on models, blind to agents.

Here's the pattern. Every class already has both a walled option and a neutral one, so the fight was never "does a registry exist." It's two gaps at once. **Across clouds**, each vendor wants its registry to be the source of truth (Agent 365 proves cross-cloud *sync* is solved; whose registry wins is not). And **across classes**, the three don't join: the model registry knows a model's lineage but not its agents; the agent registry treats the model as a string; the MCP registry knows the server but not the caller.

A **registry for all** closes both gaps at once: one neutral record we own that spans every cloud *and* joins all three classes, this agent, running this model with its teacher-to-student lineage, reaching these tools, for a specific person. Nobody sells that join. It's what this series is going to build.

## One distinction worth holding onto

Registering everything is not the same as showing everything. Registration is the governance baseline: we record every actor for audit and security, always. **Discoverability** is a separate, deliberately scoped decision. A broadly useful agent is surfaced for reuse; a narrow, single-team one stays registered but out of the shared catalog. Conflate the two and we either leak the whole estate or hide it from the people who'd reuse it.

## The takeaway

We don't register a model. We register an actor: the agent, the models it runs on, the tools it can reach, all joined by lineage. And a fleet is only governable when that record spans every cloud *and answers to no single vendor.*

Next part: the gateway — how an agent reaches its MCP Servers/tools and other agents, and carries the person the whole way.

Quick gut check for anyone running agents today: if we had to produce one list of every agent in our org, its tools, its models, who it acts as, what system would we pull it from? Reply with the platform, or **"none yet."** I'm betting "none yet" wins.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

We don't deploy a model, we deploy an actor: an agent wired to our tools, our data, and the authority to act.
So the first thing a fleet needs isn't a model catalog, it's a registry of actors: every agent, the tools it can touch, the models it runs on.
Every cloud is racing to be the one registry that owns our fleet. A neutral one *we* own is still open ground. 👇 (full piece linked below)
