# Paperclip has no official image yet: run the published CLI as a non-root user (its embedded Postgres refuses root).
# `--bind lan` makes it reachable from the other compose services instead of loopback only.
FROM node:24-bookworm
USER node
WORKDIR /home/node
EXPOSE 3100
CMD ["npx", "-y", "paperclipai", "run", "--bind", "lan"]
