FROM node:24-bookworm
USER node
WORKDIR /home/node
ENV PAPERCLIP_BIND=0.0.0.0
# NOTE: verify bind/host env var name in Paperclip docs; default binds 127.0.0.1
CMD ["npx","-y","paperclipai","run"]
