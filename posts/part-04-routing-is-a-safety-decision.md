# Part 4: "Routing a model inside an agent is a safety decision"

*Attach: map with Model Portfolio + AI-LLM lane + Runtime Eval lit (PART 4 OF 12). Series tag: #GovernableIntelligence*

---

The model-portfolio playbook has one rule: send each task to the cheapest model that can handle it. Frontier for the hard stuff, a distilled 7B for the routine majority. Inside a chatbot, that rule is pure upside.

Inside an agent that *acts*, the same rule quietly becomes a safety policy, and nobody voted on it.

Here's the mechanism. An agent doesn't just read the model's output; it acts on it. So the router that drops a task from the frontier teacher down to a distilled student mid-workflow isn't making a cost decision. It's making a safety decision, because safe-on-the-teacher is not safe-on-the-student.

Small models fail at the edges of their training distribution. That's a footnote in a cost deck. In an acting agent it's the whole risk, because the edges are exactly where damage happens: the rare presentation, the atypical patient, the input nobody fine-tuned for. The cheap model handles the easy 80% beautifully and then, on the case that actually mattered, acts confidently and wrongly.

Which means model routing and agent behavior are not two problems. They're the same governance event. You cannot optimize the routing in a cost meeting and assume the safety holds somewhere else.

What that demands is escalation discipline, built into the path:

- the agent detects it has reached the edge of the student's competence: confidence signals, out-of-distribution checks;
- it routes that step up to the teacher, in real time;
- and it logs the decision, so there's a record of when and why the cheap model was overruled.

And the evaluation that decides "can the student handle this" has to run in production, on live traffic, not once, at launch, on a benchmark. A distribution you validated in March is not the distribution you're serving in September.

Most organizations have built the routing. Almost none have built the escalation. Until they do, a fleet of agents is only ever as safe as its cheapest routing decision.

Model routing and agent behavior are the same governance event.

Next part: the cheap student model is fine until it reaches the edge of its competence. How do you catch that in production, and hand back to the teacher before it acts?

#GovernableIntelligence

---

## Hook (before the "…see more" fold)

The model-portfolio rule, "route each task to the cheapest model that works," is pure upside in a chatbot.
Inside an agent that acts, it quietly becomes a safety policy: the router dropping from teacher to a cheap student mid-task is a safety decision, not a cost one.
Model routing and agent behavior are the same governance event. 👇
