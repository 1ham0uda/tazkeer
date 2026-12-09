# Tazkeer website: Next.js standalone server, non-root, no secrets baked in.
# DATABASE_URL (accounts, ADR 0007) is supplied at run time by Compose.
# Build context: the pnpm workspace root (package.json, pnpm-lock.yaml,
# packages/core and web/), see ADR 0018 and scripts/deploy-web.sh.
FROM node:24-alpine AS build
WORKDIR /ws
RUN corepack enable
# Public builds include the published Quran export (ADR 0006). "review" builds
# may also include review-only content under web/content/review, which the
# public build must never contain (checked by scripts/deploy-web.sh).
ARG TAZKEER_EDITION=public
ENV NEXT_TELEMETRY_DISABLED=1 \
    TAZKEER_EDITION=$TAZKEER_EDITION
COPY . .
# Only the website and what it depends on (not the mobile app).
RUN --mount=type=cache,id=tazkeer-pnpm,target=/pnpm-store \
    pnpm install --frozen-lockfile --filter "tazkeer-web..." --store-dir /pnpm-store
RUN pnpm --filter tazkeer-web build

FROM node:24-alpine AS run
ARG TAZKEER_EDITION=public
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    TAZKEER_EDITION=$TAZKEER_EDITION
WORKDIR /app
# The workspace standalone output keeps the web/ folder: the server runs in /app/web.
COPY --from=build --chown=node:node /ws/web/.next/standalone ./
COPY --from=build --chown=node:node /ws/web/.next/static ./web/.next/static
COPY --from=build --chown=node:node /ws/web/public ./web/public
# Hadith chapter pages are rendered on first request from these exports.
COPY --from=build --chown=node:node /ws/web/content ./web/content
WORKDIR /app/web
USER node
EXPOSE 3000
CMD ["node", "server.js"]
