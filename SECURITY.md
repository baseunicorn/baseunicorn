# Security policy

## Reporting a vulnerability
**Please don't open a public issue for security problems.**

Report privately through GitHub: **Security → Report a vulnerability** on this repository (private vulnerability reporting). Only maintainers can see the report.

Please include:
- what's affected (web app, an MCP server, the company package, Docker setup),
- steps to reproduce or a proof of concept,
- the impact you expect (data exposure, auth bypass, an agent acting without approval, and so on).

We aim to acknowledge reports within **3 working days** and to agree a fix and disclosure date with you within **14 days**. We'll credit you in the release notes unless you'd rather we didn't.

## In scope
- Authentication and authorisation in `apps/web/`
- Any way for an agent to spend money, message third parties, publish, sign, file or change prices **without a board approval**
- Secret leakage (keys in logs, responses or the repo)
- Injection through brand inputs, label images, store URLs or supplier data

## Out of scope
- Vulnerabilities in third-party libraries or MCP servers: report those upstream
- Findings that need a compromised machine or stolen credentials
- Missing hardening headers with no demonstrated impact

## Supported versions
Only the latest release on `main` gets security fixes during v0.x.
