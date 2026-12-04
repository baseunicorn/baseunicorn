---
description: Start a BUILD_PLAN_V2 phase. Usage: /phase V2-1
---
1. Read IDEA.md and the "$ARGUMENTS" section of docs/BUILD_PLAN_V2.md only. `tail -40 docs/DECISIONS.md`.
2. Create or switch to the branch named in that phase (from an up-to-date main).
3. Read the spec line ranges the phase lists, and the existing code it will extend (`rg -n` first; read by range).
4. Reply with: goal (1 line), acceptance check (1–3 lines), files you expect to touch, schema changes, risks. Then wait for "go".
5. After "go": one commit per checklist item, CI checks green each time, tick boxes as you go. Finish with the report format at the top of BUILD_PLAN_V2.md.
