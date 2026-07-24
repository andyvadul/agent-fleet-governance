---
status: "Working note"
date: 2026-07-22
purpose: Market scan of agent/tool/model registries — source material for Part 2 (concept + market) and Part 8 (the "registry for all" build). Feeds ADR open item O1 (registry placement) and O6 (cross-cloud discovery).
verified: 2026-07-22 (web check; fast-moving — re-verify before relying)
---

# Registry market scan — "who owns the list of your fleet"

Scan of the registry/directory landscape for the governed unit = **actor (agent + tools/MCP + models + lineage)**. Frames Part 2's market survey and Part 8's cross-registry sync build. Complements the ADR product landscape (`ADR-agentic-registry-gateway-poc.md`) with 2026-07 verification.

## Headline finding — "nobody sells it" is retired

Cross-cloud registry sync **now ships**. **Microsoft Agent 365** (GA 2026-05) syncs agents *out of* Amazon Bedrock, Google Vertex AI, Salesforce Agentforce, and Databricks Genie into one registry (sync in preview) with Entra Agent ID identity and lifecycle actions. So the open ground shifts from *"can it sync"* to **"whose registry is the source of truth."** Every shipping option makes a **vendor's** registry authoritative; the neutral, forkable, you-own-it version is what's missing. That is the Part 8 differentiation.

## Landscape

| Candidate | Type | Status | Registers | Cross-cloud | Neutral/open | Note for O1 / Part 8 |
|---|---|---|---|---|---|---|
| **AWS Agent Registry** (Bedrock AgentCore) | Per-cloud, build-side | Preview (2026-04) | agents, tools, skills, MCP servers | Indexes agents "wherever they run"; **federation on roadmap** | No | Approval workflow, IAM/OAuth, CloudTrail, semantic search. AWS-anchored. |
| **Databricks Unity Catalog + Unity AI Gateway** | Per-cloud, data-side | GA (2026-04) | models, MCP services, agents, skills — **+ lineage, alongside data** | Governs external models/MCP, but Databricks-centered | No | Most complete "register everything + lineage" story. OntoRank/Genie Ontology; OntoBricks (OSS). Data-gravity lock-in. |
| **Microsoft Agent 365 / Entra Agent ID** | **Meta-registry** | GA (2026-05); sync **preview** | agents synced from Bedrock, Vertex, Agentforce, Databricks | **Yes — the only one shipping cross-cloud sync** | No | One-way, *into* Microsoft's control plane, per-seat license ($15/user/mo). "Taller wall," not neutral. Closest commercial analog to the Part 8 build. |
| **Workato** | Integration-tier | Shipping | MCP servers it proxies | Within its connectors | No | Reaches SoRs you may not license; MCP-only; toll-keeper. |
| **Google Vertex / Gemini Enterprise Agent Registry** | Per-cloud | Shipping | agents (A2A-native) | Within Google | Partial (A2A) | A2A Agent Cards for discovery. |
| **AGNTCY — Agent Directory + OASF + Agent Identity** | **Open standard/directory** | LF project (donated by Cisco) | agents (schema + identity) | Yes, by design | **Yes** | DNS-like agent discovery; OASF neutral schema; verifiable cross-org identity. Strongest neutral foundation to build Part 8 ON. Partners: LangChain, LlamaIndex, Galileo, Glean. |
| **Official MCP Registry** (registry.modelcontextprotocol.io) | **Open registry** | Live; 9,400+ servers | MCP servers (tools) | Yes | **Yes** | Community-owned (Anthropic, GitHub, Microsoft, PulseMCP). "Single source of truth." Tools, not actors. MCP Server Cards (.well-known) on roadmap. |
| **A2A Agent Cards** (Linux Foundation) | **Open standard** | Governance spec ~Q3 2026 | agent capability metadata (JSON-LD) | Yes | **Yes** | Decentralized discovery (vs central registry). |
| **Kong / Portkey / LiteLLM / TrueFoundry** | AI-gateway-tier | Shipping | models + MCP (governance, not a registry of record) | Provider-agnostic | Portkey & LiteLLM OSS | Adjacent — govern LLM/MCP/A2A traffic; increasingly agent-aware. |

Governance body: **Agentic AI Foundation** (Linux Foundation, Dec 2025) stewards MCP, A2A, AGENTS.md, goose — the neutral ground the open answer aligns to.

## The troika — three registries needed for "register everything"

Each class already has walled *and* neutral homes; no single system joins them.

| Class | Neutral / open home | Walled / vendor homes | Uniquely holds |
|---|---|---|---|
| **Agents** | AGNTCY Agent Directory (OASF) | AWS Agent Registry, Microsoft Agent 365 (meta), Google Vertex/Gemini | what acts; who it may call |
| **Tools (MCP)** | official MCP Registry (OpenAPI; run private) | Docker MCP Catalog, Databricks MCP Services, per-cloud lists, PulseMCP (10k+) | what an agent can reach |
| **Models** | MLflow; Hugging Face (git-hash lineage) | Databricks Unity Catalog (lineage), SageMaker, Vertex AI, Azure ML | model provenance: version, teacher→student |

**Two gaps, not one.** (1) *Cross-cloud* — each vendor wants its registry authoritative (Agent 365 shows sync is solved; source-of-truth is not). (2) *Cross-class* — the three registries don't join: the model registry knows lineage but not which agents use the model; the agent registry treats the model as a metadata field (AGNTCY records "LLM used" as a field, not an entity); the MCP registry knows the server but not the caller. The **registry for all** (Part 8) closes both: one neutral, owned record that spans clouds *and* joins agent × model × tool × lineage.

## Implication for the build (Part 8 / O1 / O6)

The reference `registry/` should be **the open answer to Agent 365**: a **vendor-neutral store you own** that (1) registers actors on an open schema (**OASF**), (2) reconciles **bidirectionally** with each cloud's registry (AgentCore ↔ Unity ↔ Entra/Agent 365 ↔ Workato), (3) leans on the **official MCP Registry** and **A2A Agent Cards** for tool/agent discovery, and (4) **joins the three registry classes** — bridging agent (OASF/AGNTCY), tool (MCP Registry), and model (MLflow / Unity Catalog) registries under one lineage graph. Differentiators vs. every shipping option: neutral source of truth, bidirectional sync, forkable, no per-seat toll. This directly answers O1 (placement → neutral/hybrid) and O6 (cross-cloud discovery).

## Sources (verified 2026-07-22)

- Microsoft Agent 365 registry sync — https://learn.microsoft.com/en-us/microsoft-agent-365/admin/agent-registry
- Microsoft Agent 365 GA — https://www.microsoft.com/en-us/security/blog/2026/05/01/microsoft-agent-365-now-generally-available-expands-capabilities-and-integrations/
- AWS Agent Registry (preview) — https://aws.amazon.com/about-aws/whats-new/2026/04/aws-agent-registry-in-agentcore-preview/ · https://www.infoworld.com/article/4157183/aws-targets-ai-agent-sprawl-with-new-bedrock-agent-registry.html
- Databricks Unity Catalog 2026 — https://www.databricks.com/blog/whats-new-unity-catalog-data-ai-summit-2026
- AGNTCY — https://agntcy.org/ · https://docs.agntcy.org/
- Official MCP Registry — https://registry.modelcontextprotocol.io/
- Agentic AI Foundation — https://intuitionlabs.ai/articles/agentic-ai-foundation-open-standards
- AI gateways — https://www.truefoundry.com/blog/a-definitive-guide-to-ai-gateways-in-2026-competitive-landscape-comparison
- MCP registries — https://registry.modelcontextprotocol.io/ · https://github.com/docker/mcp-registry · https://www.truefoundry.com/blog/best-mcp-registries
- Model registries — https://mlflow.org/docs/latest/ml/model-registry · https://learn.microsoft.com/en-us/azure/databricks/machine-learning/manage-model-lifecycle/ · https://huggingface.co/blog/jeffboudier/jfrog-artifactory-june-2026
