# eval/ — runtime evaluation & escalation

*Ships: Part 11*

The governance you can't buy: decide, in real time, whether the model an agent is about to use is competent for *this* input — and escalate when it isn't.

## Responsibilities

- **Confidence / out-of-distribution checks** — is this input at the edge of the student model's training distribution?
- **Escalation policy** — at the edge, route the step up to the teacher model (via [`gateway/ai_llm/`](../gateway/ai_llm/)) and **log the decision** (when, why, which model overruled which).
- **Evaluation in production** — run continuously on live traffic, not once at launch on a benchmark. The distribution you validated in March is not the one you're serving in September.

## Why

Small models fail at the edges, and in an *acting* agent the edges are where damage happens — the rare case, the atypical input. A fleet of agents is only as safe as its escalation discipline.

## Interface (draft)

`assess(input, model_ctx) -> {in_distribution, confidence}` · `should_escalate(assessment, policy) -> bool` · `log_decision(record)`.
