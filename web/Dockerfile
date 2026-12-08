# Tazkeer website: Next.js standalone server, non-root, no secrets baked in.
# DATABASE_URL (accounts, ADR 0007) is supplied at run time by Compose.
FROM node:24-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM deps AS build
# Public builds include the published Quran export (ADR 0006). "review" builds
# may also include review-only content under content/review, which the public
# build must never contain (checked by scripts/deploy-web.sh).
ARG TAZKEER_EDITION=public
ENV NEXT_TELEMETRY_DISABLED=1 \
    TAZKEER_EDITION=$TAZKEER_EDITION
COPY . .
RUN pnpm build

FROM node:24-alpine AS run
ARG TAZKEER_EDITION=public
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    TAZKEER_EDITION=$TAZKEER_EDITION
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Hadith chapter pages are rendered on first request from these exports.
COPY --from=build --chown=node:node /app/content ./content
USER node
EXPOSE 3000
CMD ["node", "server.js"]
