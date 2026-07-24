# gateway/mcp/ — agent → tool lane

*Ships: Part 9*

Mediates an agent calling a tool / system of record, wrapped as an **MCP server** (Model Context Protocol).

## Responsibilities

- **Inbound**: validate the agent's token; confirm it's registered and authorized for this tool.
- **Outbound**: inject the right credentials for the target system (the agent never holds them).
- **Identity**: attach the initiating user's context so the tool enforces right-to-know.
- **Audit**: record the tool call — who (agent + user), what, when — as an **action**, not just a message.

## Interface (draft)

`authorize(agent_id, tool_id, user_ctx) -> token` · `proxy(token, request)` (optional, for tools that need mediation) · `audit(record)`.
