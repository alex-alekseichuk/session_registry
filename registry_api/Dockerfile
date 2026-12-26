# HTTP API service (fastify + pg-promise), see doc/api.txt.
FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install --omit=dev

COPY src ./src

ENV NODE_ENV=production
ENV PORT=8000

EXPOSE 8000

USER node

CMD ["node", "src/index.js"]
