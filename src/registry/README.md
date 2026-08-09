# registry/ — the estate you can see

*Ships: Part 8*

You can't govern what you can't see, and you can't prove what you didn't record. The registry is the source of truth for everything in the fleet.

## Registers

- **Agents** — identity, owner, standing authority (what it may do), lifecycle (onboarded/offboarded like an employee).
- **Tools** — the MCP servers / systems of record an agent is allowed to touch.
- **Models** — every model in the portfolio, and — for distilled models — **lineage**: which teacher taught it, on what data, evaluated against what, which version is running, inside which agent, with what authority.

## Principles

- **Register everything** (governance & audit baseline); **scope discoverability** by applicability (a narrow single-team tool stays registered but out of the shared catalog).
- **Lineage is a first-class, queryable record** — it's the compliance artifact distillation forces you to own.

## Registration at birth — how dev agents get registered

You can't technically compel a process on a laptop to register itself. You make registration the path of least resistance, detect when it's skipped, and gate shipping on it — three mechanisms, weakest enforcement to strongest:

- **Credentials are the forcing function** *(implemented)*. Agents never hold raw provider keys — model access flows through the sidecar under a grant, and the door only mints grants for registered agents. In an org that doesn't hand out raw keys, registration is the price of any model call, in dev too. A dev bringing personal keys shows up as ungoverned spend and off-path findings, not as an invisible agent.
- **Shadow-agent reconciliation** *(pattern, via `sync.py` + off-path)*. The sync layer that reconciles vendor registries doubles as a detector: an actor present in a cloud registry, or observed by off-path detection, but absent here is a shadow agent — surfaced, not silently imported.
- **The CI gate** *(documented, not built)*. Promotion to UAT/prod requires a registry record in a grantable lifecycle state — one `aifg registry get` in the deploy pipeline. No record, no deploy. This is *why* dev registration happens: the record is the ticket to ship, so scaffolding templates register on day one.

## Environments

Lifecycle (`registered → promoted → …`) expresses **maturity**, not location. Where an actor runs lives in the optional `deployments` map on its record (`{env: {revision, since}}`) — one identity across dev/uat/prod, so "which revision is live in prod" is a registry query, not a spreadsheet. Per-environment enforcement posture (dev observe/permissive, prod enforced) is door **policy**, keyed by environment — policy is data, so environments differ by policy, not by schema or architecture.

## Interface (draft)

`register(entity)` · `get(id)` · `lineage(model_id)` · `discover(query, scope)` · `deactivate(id)`. Storage behind a swappable interface (file/SQLite reference first).
