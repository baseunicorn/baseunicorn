---
description: Pick up the next unchecked task in the current phase of docs/BUILD_PLAN_V2.md and do it
---
1. Read IDEA.md, then only the current phase (first phase with an unchecked box) in docs/BUILD_PLAN_V2.md. Run `tail -40 docs/DECISIONS.md`.
2. Take the first unchecked `[ ]` task. Restate it and its acceptance check in one sentence.
3. If the phase names spec lines, read only those (`sed -n '<range>' docs/spec/SPEC_v2.md`).
4. Do it, following CLAUDE.md and the CLAUDE.md of the package you touch.
5. Run the narrowest test, then the full checks. If green: tick the box, commit `feat(<phase>): <task>`, report in 3 lines. If not: fix, or explain the blocker.
