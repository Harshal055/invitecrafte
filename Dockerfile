FROM node:22-alpine
WORKDIR /app

COPY package.json ./
COPY packages ./packages
COPY backend/package*.json ./backend/
COPY web/package*.json ./web/

RUN npm --prefix backend ci && npm --prefix web ci

COPY backend ./backend
COPY web ./web

RUN npm --prefix web run build

ENV NODE_ENV=production
ENV PORT=8081
EXPOSE 8081

CMD ["node", "backend/src/server.js"]
