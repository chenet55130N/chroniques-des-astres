FROM node:24-bookworm-slim
WORKDIR /app
COPY v13-source/architecture.json ./v13-source/
COPY v13-source/game ./v13-source/game
COPY multiplayer/server.cjs multiplayer/engine.cjs multiplayer/match.js ./multiplayer/
RUN mkdir -p /data && chown node:node /data
USER node
ENV HOST=0.0.0.0 PORT=8787 DUEL_DB=/data/rooms.sqlite
EXPOSE 8787
VOLUME ["/data"]
CMD ["node", "multiplayer/server.cjs"]
