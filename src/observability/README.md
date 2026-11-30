# observability/ — runtime behavior monitoring

*Ships: Part 11*

The door check tells you what an agent was *allowed* to do. Observability tells you what it *did* — including the paths the gateway never saw.

## Responsibilities

- **Action audit** — a runtime record of what agents actually did: tools called, agents invoked, models used, on whose behalf. Actions, not just answers.
- **Off-path detection** — flag behavior outside the governed paths: an agent hitting an unregistered port, writing its own tools, or changing its runtime.
- **Fleet view** — aggregate across agents so the estate is observable as a whole, not one trace at a time.
- **Cost close-out** — what the fleet spent, by agent, person, cost center, model and run (with agent-to-agent spend rolled up to the run that started it), reconciled against the provider's own usage report and exported for chargeback.

## Why

An agent can improvise its own exits, so gateway-only enforcement is necessary but not sufficient. This is the part where "the design is ahead of the tooling" — and therefore the most valuable to get a reference for.

## Interface (draft)

`record(action)` · `detect_off_path(agent_id, activity) -> alerts` · `fleet_view(window)` · `cost_report(window)` · `reconcile(window, provider_usage)` · `export(window, format)`.
