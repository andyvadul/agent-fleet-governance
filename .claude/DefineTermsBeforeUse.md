# You didn't define that

### (and the reader already bounced)

A writing-style reference for the *Open Ground* house voice (rigorous, human, no hype). Companion to [`DontSoundLikeAI.md`](DontSoundLikeAI.md). Distilled from a reviewer's line-by-line read of Part 1 (`[private notes]`): a sharp enterprise architect, *not* an AI specialist, who bounced off every term we used before we defined it. If he stalls, the LinkedIn reader is already gone.

It has two halves, arranged as a funnel:

- **Top (red):** the define-before-use misses to **avoid**, funnelling from the single worst offender (`distillation`, used cold) down to whole-piece patterns.
- **Bottom (green):** the **checks** to run the draft through **instead**, narrowing to the two that matter most (`/define-on-first-use`, `/read-it-cold`).

Colors mirror `DontSoundLikeAI.md`: dark red = the most flagrant miss; dark green = the core check.

## ❌ Avoid these define-before-use misses

```mermaid
flowchart TB
    A1["distillation: used cold"] --> A2["teacher &#8594; student: named, never explained"]
    A2 --> A3["frontier performance: jargon for 'the leading models'"]
    A3 --> A4["token bill: an undefined metric"]
    A4 --> A5["distilled / SLM: an acronym before its definition"]
    A5 --> A6["a 10-100x gap: between what and what?"]
    A6 --> A7["cost attribution: named, the 'so what' missing"]
    A7 --> A8["portfolio vs fleet: two words, one concept"]
    A8 --> A9["fleet: assumes the metaphor lands on its own"]
    A9 --> A10["'obviously' / 'as we know': assumed fluency"]
    A10 --> A11["the term arrives three sections before its definition"]
    A11 --> A12["the whole piece assumes a specialist reader"]

    style A1  fill:#7a1414,color:#fff,stroke:#5a0f0f
    style A2  fill:#97231d,color:#fff,stroke:#5a0f0f
    style A3  fill:#b23327,color:#fff,stroke:#5a0f0f
    style A4  fill:#c0392b,color:#fff,stroke:#5a0f0f
    style A5  fill:#d15436,color:#fff,stroke:#5a0f0f
    style A6  fill:#e2803c,color:#fff,stroke:#5a0f0f
    style A7  fill:#ea9a43,color:#222,stroke:#b06a1e
    style A8  fill:#efb14a,color:#222,stroke:#b06a1e
    style A9  fill:#f2c65a,color:#222,stroke:#b06a1e
    style A10 fill:#f6d472,color:#222,stroke:#b06a1e
    style A11 fill:#f8e08d,color:#222,stroke:#b06a1e
    style A12 fill:#fbeab0,color:#222,stroke:#b06a1e
```

## ✅ Run these checks instead

```mermaid
flowchart TB
    S1["/gloss-in-a-parenthetical"] --> S2["/plain-word-over-jargon"]
    S2 --> S3["/one-concept-one-word"]
    S3 --> S4["/name-both-sides of the comparison"]
    S4 --> S5["/explain-the-mechanism-in-a-sentence"]
    S5 --> S6["/spell-out-the-so-what"]
    S6 --> S7["/introduce-before-you-lean-on-it"]
    S7 --> S8["/no-acronym-before-its-definition"]
    S8 --> S9["/front-load-a-one-line-primer"]
    S9 --> S10["/would-a-sharp-outsider-get-this"]
    S10 --> S11["/define-on-first-use"]
    S11 --> S12["/read-it-cold: the the reviewer test"]

    style S1  fill:#dcecd2,color:#222,stroke:#8bbf6a
    style S2  fill:#c6dfb3,color:#222,stroke:#8bbf6a
    style S3  fill:#abcf8d,color:#222,stroke:#6fae52
    style S4  fill:#95c56f,color:#222,stroke:#6fae52
    style S5  fill:#7cbb58,color:#222,stroke:#4f8a36
    style S6  fill:#64ab44,color:#fff,stroke:#3a6f26
    style S7  fill:#539637,color:#fff,stroke:#3a6f26
    style S8  fill:#46862f,color:#fff,stroke:#2a5a1c
    style S9  fill:#397527,color:#fff,stroke:#2a5a1c
    style S10 fill:#2d611f,color:#fff,stroke:#1a3d11
    style S11 fill:#234f18,color:#fff,stroke:#1a3d11
    style S12 fill:#193c10,color:#fff,stroke:#0f2609
```

## The one rule

Every term earns its keep on first use: gloss it in a clause, or cut it. When in doubt, read the draft as the reviewer would, a smart reader one field over, and mark the first word that makes him stop. That word is the edit.
