---
description: Break an approved plan into an ordered task list.
argument-hint: <storyId>
---

Goal: produce `specs/$1/tasks.md` from `specs/$1/plan.md`.

Rules:

- Each task is independently committable and has a clear acceptance check
  (e.g. "`vitest` for X passes").
- Number tasks sequentially. Note dependencies between them.
- Do not write code. Do not modify the spec or the plan.
- Stop after writing tasks.md and wait for approval.
