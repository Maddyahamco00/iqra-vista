# ─────────────────────────────────────────────────────────────
# Stage 1: Builder — install deps and compile the NestJS app
# ─────────────────────────────────────────────────────────────
FROM node:18-alpine AS builder

WORKDIR /app

# Install dependencies. This npm-workspaces monorepo keeps its lockfile at the
# repo root, so apps/api has no package-lock.json — `npm install` (not `npm ci`)
# is used to build the app as a self-contained context.
COPY package*.json ./
RUN npm install

# Prisma schema must be present before generating the client
COPY prisma ./prisma/
RUN npx prisma generate

# Copy the rest of the source and compile (NestJS -> dist/)
COPY . .
RUN npm run build

# ─────────────────────────────────────────────────────────────
# Stage 2: Production — lean runtime image
# ─────────────────────────────────────────────────────────────
FROM node:18-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

# Production dependencies only
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

# Compiled output from the builder stage
COPY --from=builder /app/dist ./dist
# Generated Prisma client (engine + types)
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
# Prisma schema & migrations for `prisma migrate deploy` at runtime
COPY --from=builder /app/prisma ./prisma

EXPOSE 3001

# Health check against the Swagger docs route (served at /api/docs)
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/api/docs', (r) => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "dist/main"]
