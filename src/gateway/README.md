# gateway/ — the three-lane gateway

An agent consumes three things, so the gateway has three lanes — each mediating a different target, each with its own policy and telemetry:

- [`mcp/`](mcp/) — **`agent → tool`**: policy, credential injection, audit. *(Part 9)*
- [`a2a/`](a2a/) — **`agent → agent`**: discovery, authorization. *(Part 9)*
- [`ai_llm/`](ai_llm/) — **`agent → model`**: routing, failover, token metering + cost attribution. *(Part 10)*

## Identity, end-to-end

Every lane carries the **initiating user's identity** (impersonation-style: service + user context), so a downstream tool, agent, or model only ever returns what that human has the right to see. This is the PHI / right-to-know guarantee, enforced architecturally rather than by policy promise.

An agent with no person behind the work — a scheduled or background agent — runs on a **standing** grant: it still names a human (its accountable owner from the registry), but what it may see is bounded by the agent's own entitlements, never the owner's.

## Off the hot path

The gateway is an enforcement and metering point, not a per-message proxy. Working model: the caller gets a short-lived, scoped token, then talks **directly** to the target for the rest of the session. The gateway authorizes and records; it does not sit in the middle of every message.

For the `ai_llm/` lane this refines into **two planes**, both the gateway's: policy and token minting at the door (control plane, off the hot path), and a gateway-owned **routing sidecar** in the agent's deployment making per-request decisions locally (data plane, in the hot path) — see [`ai_llm/`](ai_llm/).

## Not everything goes through the gateway

An agent can call any port, write its own tools, and change its runtime. The gateway governs the paths it's on; [`observability/`](../observability/) covers the rest. Design the gateway assuming it is necessary but not sufficient.

The converse holds too: on the paths it **does** govern, the gateway is mandatory, not advisory — a governed MCP server sits behind network policy that admits only the governed path (see [`mcp/`](mcp/)), so an agent can't step around the checkpoint to reach a system of record directly.
