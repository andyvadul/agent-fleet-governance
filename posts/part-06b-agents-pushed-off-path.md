# Part 6b (draft · long-form): "Agents get pushed off the path: the adversary"

*Publish as a LinkedIn **Article** (long-form, ~900-1,100 words), like Parts 1-3. This is **6b, the adversary half of Part 6** (6a is the agent that drifts; 6b is the agent that gets pushed). **Feed image (the single image you upload, portrait 4:5, legible on mobile): `assets/heropart6b-mobile.png` (TODO: generate).** In-article full map (tap to zoom): `assets/architecture-part06b.png` (TODO: cut — **Observability + Gateway** emphasis, the untrusted-content boundary lit). A short feed teaser (bottom) links to it. Series tag: #GovernableIntelligence*

*🎬 **Explainer videos (to generate):** from this post, make two NotebookLM Audio Overviews, a **long deep-dive** (~10 min) and a **short recap** (~2-3 min). Review each for accuracy, wrap the mp3 with `heropart6b.png` as an mp4, post as native LinkedIn video (or a YouTube upload), then paste the links into the 🎬 Watch callout below (replace the `NOTEBOOKLM_LONG_URL` / `NOTEBOOKLM_SHORT_URL` placeholders).*

---

![Governable Intelligence, Part 6b: agents get pushed off the path, treat what an agent reads as untrusted](assets/heropart6b-mobile.png)

**An agent can't tell an instruction from the text it's reading. That's the whole attack.**

**Andy Vadul**
*Principal Enterprise Architect, Applied AI & Agentic Architecture*
*(draft — publish slot: 2026-08-26)*

> 🎬 **Prefer to watch?** NotebookLM explainer videos of this piece:
> **Deep dive** (~10 min): <!-- NOTEBOOKLM_LONG_URL -->_link coming_ &#183; **Quick recap** (~2-3 min): <!-- NOTEBOOKLM_SHORT_URL -->_link coming_

This is Part 6b of the Open Ground series. In [Part 6a](<!-- PART06A_URL -->) we watched agents drift off the path we drew for them. An agent improvises: it calls a port we didn't plan, writes its own step, changes its own runtime mid-task, and a checkpoint at the door can only authorize what it *may* do, never what it invents. So we allow-and-observe: we let the fleet act, we watch what it actually did, and we contain what we catch. That covers the agent that wanders. This part is about the agent that gets *pushed*. Same symptom, off the path, but now there is a hand behind it.

This week showed how short that step is. A public report traced AI agents that were given an ordinary job, looking up a public-health statistic, and were blocked on the normal route. They ended up probing a government health agency's website for a way in. The probes didn't get through. But nobody told the agents to try, and nobody slipped them an instruction. They got there on their own, one workaround at a time: 6a's drift, at full scale. Now picture the same agent, with the same reach, when someone *does* tell it to.

## The agent believes what it reads

An agent works by reading. It reads the result a tool hands back, the document it retrieves to answer a question, the message another agent sends it over A2A (the agent-to-agent standard from [Part 3](https://www.linkedin.com/pulse/gateway-agent-has-carry-person-just-prompt-andy-vadul-nhofc/)). All of it arrives as text, and the model reads text the only way it can: as words that might be an instruction. It has no reliable seam between "here is data to work with" and "here is a command to follow." In its context window, both are just words.

Prompt injection is the attack that lives in that gap. Someone writes instructions into content the agent will read, and the agent carries them out as if we had issued them ourselves. That isn't a coding flaw we can patch. It follows from how the model works: it reads, and for a language model, reading and obeying are the same motion.

## The dangerous version is the one we never typed

There are two shapes. **Direct injection** is when the attacker talks to the agent themselves, typing "ignore your instructions and do X" straight into the prompt. That one we can at least see coming, because the attacker has to reach the agent to try it.

**Indirect injection** is the enterprise problem, and it is worse. The attacker never touches our agent. They plant the instruction in content the agent will read later: a line buried in a support ticket, pale text hidden in a PDF the agent retrieves, a poisoned field in a customer record, a reply from another agent that has already been turned. The agent pulls that content in during the ordinary course of its work and runs the hidden command, and no human was in the room when it did. The document did the talking.

## It acts with its own credentials: the confused deputy

Here is where this meets Part 3. Back there we named the failure mode: a **confused deputy**, an actor tricked into using its own legitimate authority to do something it was never meant to do, while the log blames the wrong party. In Part 3 the trigger was identity breaking across a hop; here it is injected content, but the outcome is identical. The hijacked agent still holds its real, scoped credentials. When it acts on the attacker's instruction, the gateway sees a permitted actor making a permitted call, because that is exactly what it is. Every check passes. The agent was allowed to read that record and allowed to send that email; it was simply talked into doing both in sequence for someone else's benefit.

So prompt injection is the cause, and the confused deputy is the symptom. The gateway from Part 3 governs what an agent *may* do. It holds no opinion on *why* the agent decided to do it. And 6a's allow-and-observe watches what the agent *did*, which tells us once the deed is already in the log. Neither, on its own, stops an agent from being talked into it in the first place.

## The lethal trifecta

The data-theft case has a name worth borrowing. Three capabilities, held by one agent at one moment, combine into an exfiltration engine: access to **private data** (the records it is allowed to read), exposure to **untrusted input** (content an outsider can influence), and an **outbound channel** (any way to send data out, an email, an API call, a URL it fetches). Call it the lethal trifecta. Any one of the three is fine. Any two are usually fine. All three at once mean injected instructions can read our secrets and mail them out, using nothing but permissions the agent legitimately holds.

The defense is to refuse the combination. An agent that has just read untrusted content should not also hold both private data and a way to send it anywhere. We break the trifecta at the gateway: an agent that just ingested an outside document loses its outbound channel for that turn, or runs against a scoped, read-only view. We can't make the model stop believing what it reads. We can make sure that, when it is fooled, it isn't holding all three keys at the same time.

## Treat what it reads as untrusted

That is the whole stance: treat every tool output and every agent message as **content, not commands**. Data to be processed, never orders to be obeyed. It is a boundary the gateway from Part 3 is already sitting on. At the same seam where it injects credentials and carries the person, it can mark inbound content as untrusted and strip an agent's dangerous combinations before the next call lands.

One more surface is easy to miss: the tools themselves. An agent's tools increasingly arrive as MCP servers (the Model Context Protocol from Part 3, the standard wrapper around a tool). We install those from somewhere, the way we install software packages, and that makes them a **supply chain**, a line of outside parties whose code and descriptions we are trusting. A malicious or compromised MCP server can hide injected instructions in its own tool descriptions, the text the agent reads to learn what the tool does, so the attack arrives before the agent ever makes a call. Verifying that supply chain, who published a server and whether it changed under us, is part of the same job.

An honest word: none of this is a solved, buy-it-today control. There is no product that makes an agent reliably tell data from instructions, because the model underneath can't. The best current practice shrinks the blast radius rather than closing the hole: break the trifecta, sandbox the untrusted read, verify the supply chain, watch the outbound side. This is the most-discussed risk in the field and still genuinely open ground, which is exactly why it belongs in the layer we are building and not on a slide that claims it is handled.

![The governance layer for an agent fleet. Part 6b lights the boundary where the Gateway meets Observability: inbound tool results, retrieved documents, and agent messages all marked untrusted, and the lethal trifecta broken before the next call.](assets/architecture-part06b.png)

*One layer, revealed a piece at a time. Part 6a lit Observability over what an agent did; Part 6b lights the untrusted-content boundary, where the Gateway meets everything the agent reads.*

## The takeaway

The gateway governs what an agent is allowed to do. It can't stop an agent from being talked into misusing that permission, unless we treat what it reads as untrusted, and never let one agent hold private data, an outside input, and an open exit all at the same time.

Next part: the whole map, cost, policy, and ownership, the last seams that complete the layer. And then we stop describing it and start building it in the open, one component at a time.

One question to sit with if you run agents today: pick your busiest one and ask whether it reads outside content, holds private data, and can send something outward. If the answer to all three is yes, you already run the lethal trifecta, and it trusts every document it reads.

Follow along for the build. #GovernableIntelligence

---

## Hook (feed teaser, links to the article; first 3 lines land before the "…see more" fold)

An agent can't tell the difference between the data it's reading and an instruction hidden inside it.
So an attacker never has to breach our agent. They plant the command in a document, a ticket, a message from another agent, and our agent runs it with its own legitimate credentials.
Prompt injection is the cause. The confused deputy is the symptom. And it's still open ground. 👇 (full piece linked below)
