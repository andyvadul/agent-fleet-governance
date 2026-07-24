# gateway/a2a/ — agent → agent lane

*Ships: Part 9 · provisional*

Mediates an agent calling **another agent** (agent-to-agent). A2A has not fully proven out in practice, so this lane is deliberately minimal and marked provisional — MCP is the reliably reusable building block today.

## Responsibilities

- **Discovery**: find agents by capability, scoped by applicability (registry-backed).
- **Authorization**: confirm the calling agent may invoke the target; carry the initiating user's identity through the hop so authority doesn't get laundered.
- **Audit**: record the agent→agent invocation as part of the action chain.

## Open questions

- Does A2A take off at all, or does orchestration stay per-app and heterogeneous?
- How is authority bounded across a chain of agents so a low-privilege caller can't reach a high-privilege capability transitively?

## Interface (draft)

`discover(capability, scope)` · `authorize(caller_id, target_id, user_ctx) -> token` · `audit(record)`.
