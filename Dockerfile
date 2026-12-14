FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
COPY .openai/ ./.openai/
COPY scripts/ ./scripts/
COPY static/ ./static/
COPY worker/ ./worker/
COPY drizzle/ ./drizzle/
COPY server/ ./server/
RUN node scripts/build.mjs && node scripts/validate-artifact.mjs && node scripts/check-seo.mjs && node scripts/test-server.mjs
EXPOSE 8080
CMD ["node", "server/index.mjs"]
