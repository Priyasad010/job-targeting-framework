# Multi-stage build: install, build, then a small image that only runs the app.
# Build:  docker build -t job-targeting .
# Run:    docker run -p 3000:3000 -e DATABASE_URL=... job-targeting

# ---- deps: install every dependency (prisma generate runs as a postinstall step) ----
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# The Prisma schema and config must exist before npm ci, because postinstall generates the client.
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN npm ci

# ---- migrate: a one-off job that applies migrations and seeds the database ----
# Used by docker compose (profile "app"). Not part of the final image.
FROM deps AS migrate
COPY tsconfig.json ./
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed"]

# ---- build ----
FROM deps AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 BUILD_STANDALONE=1
COPY . .
RUN npm run build

# ---- run: the final image ----
FROM node:24-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0

# Run as a normal user, not root.
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
USER app

EXPOSE 3000
# Healthy only when the app answers and /api/health reports the database and pgvector are up.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
