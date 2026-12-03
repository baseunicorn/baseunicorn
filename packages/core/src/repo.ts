/** GitHub owner/repo and install commands (client-safe: no data imports). Change REPO only when the repo moves. */
export const REPO = "baseunicorn/baseunicorn";
export const REPO_URL = `https://github.com/${REPO}`;
export const CLONE_COMMAND = `git clone ${REPO_URL} baseunicorn`;
/** Self-host quickstart: clone, add keys, start Postgres + web with Docker. */
export const QUICKSTART_COMMAND = `${CLONE_COMMAND} && cd baseunicorn && cp .env.example .env && docker compose -f deploy/docker-compose.yml up --build`;
