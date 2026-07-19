# Week 2 — "The unit you govern is the agent, not the model"

*Attach: map with the Agent Fleet layer lit (STEP 1 OF 6). Series tag: #GovernableIntelligence*

---

Last week I argued that cost is a solved problem and governance is still open ground. Here's the first place teams get lost on that ground: they set out to govern the model. But the model was never the thing that acts.

A model emits text. An **agent** takes action. That one difference is the whole reason governance is hard.

Three things an agent adds that a bare model does not:

It **acts**. An agent reaches into your systems of record — the EHR, the ticketing queue, the payment rail — and does things. A wrong sentence from a model is embarrassing. A wrong action from an agent is an incident.

It **composes**. Agents call other agents (the emerging standard is agent-to-agent, A2A). So risk stops being one request and one reply; it chains across a set of actors, each handing work to the next.

It **carries authority**. An agent isn't a one-off API call — it's a standing identity, credentialed, onboarded and offboarded like an employee. It has rights. It keeps them until you take them away.

Put those together and the unit you actually have to govern is the agent, not the model underneath it. Which means the thing you register, meter, and monitor is an *actor* — and your registry isn't a list of models. It's a registry of the agents you run, the tools each one is allowed to touch, and the models that power them.

This is also why "we switched to a cheaper model" is the wrong headline. Wrap a cheap distilled model in an agent that can act on patient data, and the cost saving and the risk are suddenly living several orders of magnitude apart. The model got cheaper. The actor got no safer.

You don't register models. You register actors.

Next week: why choosing that cheaper model *inside* an agent isn't a cost decision at all — it's a safety decision.

#GovernableIntelligence

---

## Hook (before the "…see more" fold)

Teams trying to govern AI keep reaching for the model. But the model isn't the thing that acts — the agent is.
A model emits text; an agent reaches into your systems of record, calls other agents, and carries standing authority.
You don't register models. You register actors. 👇
