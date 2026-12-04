---
description: Look up a SPEC_v2 topic without loading the whole spec. Usage: /spec <topic>
---
1. Open docs/spec/INDEX.md and find the section(s) for "$ARGUMENTS" in the Topic table (or the Section table).
2. Read only those line ranges with `sed -n '<start>,<end>p' docs/spec/SPEC_v2.md`.
3. Check the "Resolved conflicts" table in INDEX.md; it overrides the spec.
4. Answer in at most 15 lines: what the spec requires, what IDEA.md/BUILD_PLAN_V2 changed, and which core contract file applies.
