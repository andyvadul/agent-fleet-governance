# registry/ — the estate you can see

*Ships: Week 8*

You can't govern what you can't see, and you can't prove what you didn't record. The registry is the source of truth for everything in the fleet.

## Registers

- **Agents** — identity, owner, standing authority (what it may do), lifecycle (onboarded/offboarded like an employee).
- **Tools** — the MCP servers / systems of record an agent is allowed to touch.
- **Models** — every model in the portfolio, and — for distilled models — **lineage**: which teacher taught it, on what data, evaluated against what, which version is running, inside which agent, with what authority.

## Principles

- **Register everything** (governance & audit baseline); **scope discoverability** by applicability (a narrow single-team tool stays registered but out of the shared catalog).
- **Lineage is a first-class, queryable record** — it's the compliance artifact distillation forces you to own.

## Interface (draft)

`register(entity)` · `get(id)` · `lineage(model_id)` · `discover(query, scope)` · `deactivate(id)`. Storage behind a swappable interface (file/SQLite reference first).
