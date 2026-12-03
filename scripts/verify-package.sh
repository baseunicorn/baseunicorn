#!/usr/bin/env bash
# Lints the company/ content package (replaced by `pnpm content:check` in Phase 2). Exit 1 on errors.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
import os, re, sys, yaml
C="company"; err=[]
def fm(p):
    t=open(p).read()
    m=re.match(r"^---\n(.*?)\n---\n", t, re.S)
    if not m: err.append(f"{p}: missing front-matter"); return {}
    try: return yaml.safe_load(m.group(1)) or {}
    except Exception as e: err.append(f"{p}: bad YAML {e}"); return {}
co=fm(f"{C}/COMPANY.md")
for k in ["name","description","slug","schema","version","license"]:
    if k not in co: err.append(f"COMPANY.md missing {k}")
agents={}
for a in os.listdir(f"{C}/agents"):
    p=f"{C}/agents/{a}/AGENTS.md"; d=fm(p); agents[a]=d
    for k in ["name","title","reportsTo","skills"]:
        if k not in d: err.append(f"{p}: missing {k}")
skills=set(os.listdir(f"{C}/skills"))
for a,d in agents.items():
    r=d.get("reportsTo")
    if r and r not in agents: err.append(f"agent {a}: reportsTo {r} not found")
    for s in d.get("skills") or []:
        if s not in skills: err.append(f"agent {a}: skill {s} not found")
for s in skills:
    d=fm(f"{C}/skills/{s}/SKILL.md")
    if d.get("name")!=s: err.append(f"skill {s}: name mismatch")
    if not d.get("description"): err.append(f"skill {s}: no description")
for t in os.listdir(f"{C}/teams"):
    p=f"{C}/teams/{t}/TEAM.md"; d=fm(p)
    for ref in [d.get("manager")]+(d.get("includes") or []):
        if ref and not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(p),ref))): err.append(f"{p}: broken ref {ref}")
for root,_,files in os.walk(f"{C}/packs"):
    for f in files:
        if f.endswith(".yaml"):
            for r in yaml.safe_load(open(os.path.join(root,f))) or []:
                for k in ["id","severity","status"]:
                    if k not in r: err.append(f"{f}: rule missing {k}")
                if r.get("status")!="baseline" and not (r.get("source") and r.get("as_of")): err.append(f"{f}:{r.get('id')}: needs source and as_of")
stubs=sum(1 for s in skills if "status: stub" in open(f"{C}/skills/{s}/SKILL.md").read())
print(f"agents={len(agents)} skills={len(skills)} stubs={stubs} teams={len(os.listdir(C+'/teams'))}")
if err: print("\n".join("ERROR "+e for e in err)); sys.exit(1)
print("OK")
PY
