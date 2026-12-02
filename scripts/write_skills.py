#!/usr/bin/env python3
"""Render company/skills/<slug>/SKILL.md from scripts/skills/{hero,core}.py.
Skills with hand-written content (not 'status: stub' and not listed here) are left untouched.
Run: python3 scripts/write_skills.py"""
import os, re, sys, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts", "skills"))
from hero import HERO, merge_existing
from core import CORE

SK = os.path.join(ROOT, "company", "skills")
used_by = {}
for a in os.listdir(os.path.join(ROOT, "company", "agents")):
    t = open(os.path.join(ROOT, "company", "agents", a, "AGENTS.md")).read()
    for s in re.findall(r"^  - ([a-z0-9-]+)$", t.split("---")[1], re.M):
        used_by.setdefault(s, []).append(a)

def fm(d):
    return "---\n" + "\n".join(f"{k}: {v if str(v).startswith('[') else json.dumps(v, ensure_ascii=False)}" for k, v in d.items()) + "\n---\n"

def title(slug):
    return slug.replace("in-", "", 1).replace("-", " ").capitalize() + (" (India)" if slug.startswith("in-") else "")

def packs_for(slug):
    return "[in-food-supplements, global-packaged-goods]" if slug.startswith("in-") else "[global-packaged-goods]"

def render_hero(slug, h):
    lines = [fm({"name": slug, "description": h["description"], "status": "ready", "reviewed_by": "pending — Varun to confirm thresholds", "packs": "[" + ", ".join(h["packs"]) + "]", "source": "original", "approval": h["approval"]}),
             f"# {title(slug)}\n", "## When to use", *[f"- {x}" for x in h["when"]], "", "## Inputs", *[f"- {x}" for x in h["inputs"]], "",
             "## Steps", *[f"{i+1}. {x}" for i, x in enumerate(h["steps"])], "", "## Decision rules (starting points — tune weekly)", *[f"- {x}" for x in h["rules"]], "",
             "## Output", h["output"], "", "## Approval", f"Request text: \"{h['approval_text']}\"", "Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.", "",
             "## Quality checklist", *[f"- [ ] {x}" for x in h["checklist"]], "- [ ] Nothing irreversible done without approval", ""]
    if h["refs"]: lines += ["## References", *[f"- {x}" for x in h["refs"]], ""]
    lines += [f"_Used by: {', '.join(sorted(used_by.get(slug, [])))}_", ""]
    return "\n".join(lines)

def render_core(slug, c):
    desc, approval, steps, rules, output = c
    lines = [fm({"name": slug, "description": desc, "status": "draft", "packs": packs_for(slug), "source": "original", "approval": approval}),
             f"# {title(slug)}\n", "## Steps", *[f"{i+1}. {x}" for i, x in enumerate(steps)], "", "## Decision rules", *[f"- {x}" for x in rules], "",
             "## Output", output, "", "## Approval",
             ("None needed to prepare the work." if approval == "none" else f"Required: {approval}. Write the request with what, why, cost, expected impact and the alternative, then wait for the board."), "",
             "## Quality checklist", "- [ ] Every external fact has a source and date", "- [ ] Numbers add up (show the working)", "- [ ] Nothing irreversible done without approval", "",
             f"_Used by: {', '.join(sorted(used_by.get(slug, [])))}_", ""]
    return "\n".join(lines)

written, skipped = 0, []
for slug in sorted(os.listdir(SK)):
    p = os.path.join(SK, slug, "SKILL.md")
    cur = open(p).read()
    if slug in merge_existing():
        new = re.sub(r"^status: .*$", "status: ready\nreviewed_by: pending — Varun to confirm thresholds", cur, count=1, flags=re.M)
        if "reviewed_by" not in cur: open(p, "w").write(new); written += 1
        continue
    if slug in HERO: open(p, "w").write(render_hero(slug, HERO[slug])); written += 1
    elif slug in CORE:
        if "status: stub" in cur: open(p, "w").write(render_core(slug, CORE[slug])); written += 1
    elif "status: stub" in cur: skipped.append(slug)
print(f"written={written} still-stub={skipped}")
missing = set(CORE) | set(HERO)
print("unknown slugs in data:", sorted(s for s in missing if not os.path.isdir(os.path.join(SK, s))))
