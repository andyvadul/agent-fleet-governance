# gateway/mcp/ — agent → tool lane

*Ships: Part 9*

Mediates an agent calling a tool / system of record, wrapped as an **MCP server** (Model Context Protocol) — or reached as a **plain REST API** registered as the tool's `endpoints.api`. Both go through the same proxy, grant check, credential injection and audit; the event's `detail.protocol` says which. This is the tool lane, not an MCP-only lane.

## Responsibilities

- **Inbound**: validate the agent's token; confirm it's registered and authorized for this tool.
- **Outbound**: inject the right credentials for the target system (the agent never holds them).
- **Identity**: attach the initiating user's context so the tool enforces right-to-know.
- **Audit**: record the tool call — who (agent + user), what, when — as an **action**, not just a message.

## Deployment assumption — the network fence

Enforcement on this lane is two-layer, and the reference ships only the first:

- **Application layer (this module):** the MCP server accepts only gateway-minted, scoped grants; `proxy()` stays inline for servers that can't validate grants themselves.
- **Network layer (the deployer's half):** governed MCP servers sit behind network security policy — mesh/mTLS identity, security groups, private endpoints — that admits traffic **only from the governed path** (gateway + sidecars). Without this fence the gateway is advisory, not mandatory: an agent can connect to the tool directly and the grant check never runs. The fence is also what makes the inline `proxy()` non-bypassable for third-party servers.

This fences the **governed** tools only. Endpoints an agent invents or reaches on its own are deliberately not blocked — that is [`observability/`](../../observability/)'s allow-and-observe ground.

## Interface (draft)

`authorize(agent_id, tool_id, user_ctx) -> token` · `proxy(token, request)` (optional, for tools that need mediation) · `audit(record)`.
