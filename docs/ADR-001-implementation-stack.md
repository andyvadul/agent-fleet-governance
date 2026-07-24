---
status: "Proposed"
date: 2026-07-23
decision-makers: Andy Vadul (Principal Enterprise Architect)
informed: series readers, future contributors
supersedes: n/a
---

# ADR-001: Implementation Stack for the Agent Fleet Governance Layer

## Context and Problem Statement

The ROADMAP identifies an open decision: **"Implementation stack — decide before Week 7. Python (broadest reach in the agent/MCP ecosystem; safest default) vs. TypeScript (sits closer to the app/gateway tier)."**

Through design discussion the requirements have sharpened beyond a single-language choice. The system has **two distinct runtime surfaces** with different deployment models, audiences, and ecosystem dependencies:

1. **The Uber Registry** — a serverless web application (admin UI, browse/search, lineage visualization, open read access, registration API) that humans and sync agents interact with.
2. **Per-cloud sync agents** — lightweight workers deployed *inside* each cloud platform (AWS, Databricks, Azure, Workato) that watch the respective vendor registry and reconcile registrations bidirectionally back to the neutral store.
3. **The governance backend** (Weeks 9–11) — gateway lanes (MCP proxy, A2A broker, AI/LLM router), runtime eval, and observability — agent-facing infrastructure that speaks MCP/A2A/LLM protocols.

The decision must also address **deployment portability**: the reference must deploy to Vercel (primary, zero-friction) with documented alternative paths into AWS and Azure for enterprises that require everything inside their perimeter.

## Decision Drivers

* **Zero-friction fork-and-deploy.** The series CTA is "fork it, break it, tell me what's missing." A contributor or evaluator should go from repo → running instance in under two minutes.
* **Serverless-native for the registry app.** No servers to manage, no idle cost, scales to zero — appropriate for a reference that may sit dormant between demos.
* **Per-cloud agents must be native to their platform.** A sync agent watching AWS AgentCore must run on Lambda (or AgentCore itself); one watching Unity Catalog must run as a Databricks Job; one watching Agent 365 must run on Azure Functions. The SDKs are Python-first in every case.
* **The MCP/A2A/LLM ecosystem is Python-first.** Official MCP SDK, A2A SDK, LiteLLM, MLflow, OpenTelemetry GenAI, Bedrock SDK — all Python-native.
* **Audience accessibility.** Enterprise architects, platform engineers, and data engineers working in the AI/agent space overwhelmingly work in Python. The frontend/admin surface should be approachable by full-stack developers (TypeScript/React).
* **Shared contract, not shared language.** The two surfaces communicate over a well-defined API — the contract is language-agnostic (OpenAPI + JSON Schema / OASF-aligned).
* **Cloud-neutral positioning.** The reference must not appear to favor one cloud. Vercel (above-cloud) as primary deploy; AWS and Azure as documented alternatives.
* **Clarity over completeness.** This is a reference to learn from and fork — not a production platform.

## Considered Options

### Option A — All Python (FastAPI + React SPA)

FastAPI backend, separate React frontend (Vite), deployed as Lambda + S3/CloudFront or equivalent.

* Good: one ecosystem for backend + sync agents; Python everywhere.
* Bad: two deployment artifacts (API + SPA), no SSR, more complex deploy story, no one-click Vercel path, frontend feels bolted-on rather than integrated.

### Option B — All TypeScript (Next.js + custom MCP/gateway)

Next.js full-stack for registry app *and* gateway/eval layers, with MCP/A2A/LiteLLM accessed via child processes or REST wrappers.

* Good: single language across the repo.
* Bad: fighting the ecosystem — MCP SDK, LiteLLM, Bedrock SDK, Databricks SDK are all Python. Writing adapters around Python libraries from TypeScript adds complexity without clarity. Sync agents still need Python for platform SDKs.

### Option C — TypeScript for the serverless web app, Python for sync agents and governance backend (Recommended)

Next.js (App Router) for the Uber Registry (UI + API routes, serverless). Python for per-cloud sync agents and the governance backend (gateway, eval, observability). Shared contract via OpenAPI / JSON Schema.

* Good: each surface uses the natural language for its ecosystem. Zero-friction Vercel deploy for the app. Python sync agents deploy natively in each cloud. Gateway/eval layers use MCP/LiteLLM/OTel directly. Clean separation — the two sides are *clients* of each other's APIs.
* Bad: contributors need comfort in both TypeScript and Python. Mitigated by clear module boundaries and the fact that most contributors will work on *one* surface, not both.

## Decision Outcome

**Chosen: Option C — TypeScript (Next.js) for the registry app; Python for sync agents and governance backend.**

### Registry App (TypeScript / Next.js)

| Concern | Choice | Rationale |
|---|---|---|
| Framework | **Next.js 15** (App Router, Server Components) | SSR + API routes in one artifact; serverless-native |
| UI | **React 19** + Tailwind CSS + shadcn/ui | Fast to build, accessible, widely understood |
| Database | **Turso** (libSQL / SQLite edge) — primary; Postgres (Neon) as alt | Zero cold-start on Vercel; SQLite-compatible for local dev |
| ORM | **Drizzle** | Type-safe, edge-compatible, lightweight |
| Auth | **NextAuth.js v5** (Auth.js) | Pluggable providers; GitHub OAuth for open contributors; enterprise IdP for internal |
| Validation | **Zod** (mirrors JSON Schema contracts) | Runtime + TypeScript type inference |
| Deploy (primary) | **Vercel** | One-click from repo; free tier; zero config |
| Deploy (alt — AWS) | **SST v3** (OpenNext → Lambda + CloudFront + DynamoDB) | IaC, stays inside AWS perimeter |
| Deploy (alt — Azure) | **Azure Static Web Apps** or **Azure Functions** adapter | For Microsoft-shop forks |

### Per-Cloud Sync Agents (Python)

| Concern | Choice | Rationale |
|---|---|---|
| Runtime | **Python 3.12+** | Platform SDK compatibility |
| Packaging | **uv** + `pyproject.toml` | Fast, modern, reproducible |
| Schema validation | **Pydantic v2** | JSON Schema ↔ Python models; OASF alignment |
| AWS sync agent | **Lambda** (or AgentCore-native) | `boto3`, Bedrock AgentCore SDK |
| Databricks sync agent | **Databricks Job** (or Serverless Function) | `databricks-sdk`, Unity Catalog APIs |
| Azure sync agent | **Azure Function** | `azure-identity`, `msgraph-sdk` |
| MCP Registry sync | **Lambda or any** | `httpx` + official MCP Registry API |
| Shared logic | `sync-agents/shared/` | Common reconciliation, conflict resolution, schema mapping |

### Governance Backend — Gateway, Eval, Observability (Python)

| Concern | Choice | Rationale |
|---|---|---|
| HTTP framework | **FastAPI** (async / uvicorn) | Typed, async-native, auto-docs |
| MCP proxy | **`mcp` SDK** (official Python) | First-party; proxy/gateway patterns documented |
| A2A broker | **`a2a-sdk`** (Google / Linux Foundation) | First-party |
| AI/LLM gateway | **LiteLLM** (library mode) | Already in-house; token metering built-in |
| Observability | **OpenTelemetry** (GenAI semantic conventions) | Vendor-neutral; Datadog/Jaeger ingest OTLP |
| Persistence | **SQLite** (reference) / Postgres (production) | ROADMAP: "start with SQLite, leave interface swappable" |
| Testing | **pytest** + `httpx` (async) | Standard |

### Shared Contracts (Language-Agnostic)

| Artifact | Format | Role |
|---|---|---|
| `contracts/agent.schema.json` | JSON Schema (OASF-aligned) | Actor registration: agent + tools + models + lineage |
| `contracts/tool.schema.json` | JSON Schema | MCP server registration |
| `contracts/model.schema.json` | JSON Schema | Model + teacher→student lineage |
| `contracts/openapi.yaml` | OpenAPI 3.1 | Registry API spec — the contract between app and sync agents |

## Repository Layout

```
agent-fleet-governance/
├── docs/                      # Decision records, guides
│   └── ADR-001-implementation-stack.md
│
├── src/
│   ├── registry-app/          # TypeScript · Next.js (serverless)
│   │   ├── app/               # App Router — pages + API routes
│   │   ├── components/        # React UI (admin, browse, lineage)
│   │   ├── lib/               # DB access, sync client, auth
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── contracts/             # Language-agnostic shared schemas
│   │   ├── agent.schema.json
│   │   ├── tool.schema.json
│   │   ├── model.schema.json
│   │   └── openapi.yaml
│   │
│   ├── sync-agents/           # Python · per-cloud workers
│   │   ├── aws/               # Lambda — AgentCore registry watcher
│   │   ├── databricks/        # Job — Unity Catalog watcher
│   │   ├── azure/             # Function — Agent 365 / Entra watcher
│   │   ├── mcp-registry/      # Official MCP Registry puller
│   │   ├── shared/            # Common reconciliation logic
│   │   └── pyproject.toml
│   │
│   ├── gateway/               # Python · FastAPI (Weeks 9–10)
│   │   ├── mcp/              
│   │   ├── a2a/              
│   │   └── ai-llm/          
│   │
│   ├── eval/                  # Python (Week 11)
│   └── observability/         # Python (Week 11)
│
├── deploy/
│   ├── vercel/                # vercel.json — primary (one-click)
│   ├── aws/                   # SST / CDK — Lambda + CloudFront
│   └── azure/                 # SWA / Functions
│
├── posts/                     # Series content (existing)
└── README.md
```

## Deployment Model

```
┌─────────────────────────────────────────────────────────┐
│  Vercel (or AWS/Azure alt)                              │
│  ┌───────────────────────────────────────────────────┐  │
│  │  Registry App (Next.js)                           │  │
│  │  • Admin UI (React)                               │  │
│  │  • API routes (serverless functions)              │  │
│  │  • DB: Turso (edge SQLite) or Neon (Postgres)     │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
          ▲ register / query              ▲ push / pull
          │                               │
          │  ┌────────────────────────────┐│
          │  │  Shared Contract (OpenAPI) ││
          │  └────────────────────────────┘│
          │                               │
┌─────────┼───────────────────────────────┼───────────────┐
│  Per-Cloud Sync Agents (Python)         │               │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐   │
│  │ AWS      │ │Databricks│ │ Azure    │ │ MCP Reg  │   │
│  │ Lambda   │ │ Job      │ │ Function │ │ (any)    │   │
│  │ AgentCore│ │ Unity Cat│ │ Agent365 │ │ Official │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘   │
└─────────────────────────────────────────────────────────┘
```

## Consequences

* **Good** — one-click Vercel deploy gives immediate "fork it and run it" experience; the series demo is a working product, not a terminal screenshot.
* **Good** — sync agents run natively in each cloud, using first-party SDKs without adapter friction.
* **Good** — gateway/eval/observability layers use the MCP/A2A/LLM ecosystem directly (Python-native).
* **Good** — cloud-neutral: Vercel is above-cloud; AWS and Azure are documented alternatives; the sync agents prove multi-cloud by existing in each.
* **Good** — the "open answer to Agent 365" positioning is sharper when the UI *looks like a product* someone would use.
* **Bad** — two languages in one repo increases contributor onboarding time. Mitigated by clean separation (each surface is independently buildable) and the reality that most AI/platform engineers already work across both.
* **Bad** — two package managers (`npm` + `uv`). Mitigated by a top-level `Makefile` or `just` taskrunner that wraps both.
* **Neutral** — database choice (Turso vs. Postgres) may need revisiting if the registry grows beyond reference scale, but the Drizzle ORM makes switching a migration, not a rewrite.

## Confirmation

* The registry app deploys to Vercel from a fresh fork with no configuration beyond environment variables (DB URL, auth secret).
* Each sync agent deploys independently to its target cloud with its own IaC template.
* The OpenAPI contract generates valid TypeScript types (for the app) and Pydantic models (for the agents) from one source.
* Week 8 demo: an agent registered in AWS AgentCore appears in the Uber Registry UI within one sync cycle.

## References

* ROADMAP.md — open decision: "Implementation stack — decide before Week 7"
* ADR-20260618 (internal) — PoC architecture, D1–D11, O1–O15
* PAT-20260616 (internal) — platform selection pattern
* Series plan — Part 8 ships the registry; "the open answer to Agent 365"
* Registry market scan (2026-07-22) — landscape informing the sync-agent targets
