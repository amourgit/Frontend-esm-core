# syntax=docker/dockerfile:1
#
# Build de production EGEN Core — reproduit le cycle local :
#   yarn install → yarn build:prod → yarn prepare:prod → yarn start:prod
# L'image finale ne contient que le nécessaire pour tools/serve-prod.mjs.

# ── Stage 1 : build ──────────────────────────────────────────────────────────
# node:24-bookworm (image complet) : git et toolchain dispo pour husky/postinstall.
FROM node:24-bookworm AS build
WORKDIR /app

# Le postinstall « husky install » exige un dépôt git ; .git est exclu du
# contexte Docker, on en crée un minimal.
RUN git init -q \
 && git config user.email "docker@localhost" \
 && git config user.name "docker"

# Couche dépendances (invalide seulement si package.json/yarn.lock/.yarn/packages
# changent). Les workspaces @egen/* doivent être présents pour résoudre yarn.lock.
COPY package.json yarn.lock .yarnrc.yml turbo.json ./
COPY .yarn ./.yarn
COPY packages ./packages

# Token de publication npm (@egen-civitas/* privés) — jamais commité.
ARG NPM_AUTH_TOKEN=""
ENV NPM_AUTH_TOKEN=${NPM_AUTH_TOKEN}

RUN corepack enable && yarn install --immutable

COPY . .

# Chemins de build — identiques à ../../.env (EGEN_API_URL, EGEN_SPA_PATH,
# EGEN_PUBLIC_PATH). Les valeurs sont fixées dans deploy/prod/docker-compose.yml.
ARG EGEN_API_URL=/egen
ARG EGEN_SPA_PATH=/egen
ARG EGEN_PUBLIC_PATH=/egen
ENV EGEN_API_URL=${EGEN_API_URL} \
    EGEN_SPA_PATH=${EGEN_SPA_PATH} \
    EGEN_PUBLIC_PATH=${EGEN_PUBLIC_PATH} \
    EGEN_EXTERNAL_ALLOW_HTTP=true \
    EGEN_CONFIG_FILE=egen-config.json \
    NODE_ENV=production

# Variables de build lues À L'INTÉGRATION par rspack/dotenv (le .env racine est
# exclu du contexte — .dockerignore — car il contient des secrets : clé IA,
# mots de passe E2E…). Les valeurs sont injectées par docker compose depuis
# deploy/prod/.env via build.args (voir docker-compose.yml). Sans args, les
# défauts du framework s'appliquent (locale en, titre « Egen », marque neutre…).
ARG EGEN_ESM_DEFAULT_LOCALE=""
ARG EGEN_PAGE_TITLE=""
ARG EGEN_BRAND_DIR=""
ARG EGEN_PROXY_TARGET=""
ARG EGEN_OFFLINE=""
ARG EGEN_DEV_NO_AUTH=""
ARG EGEN_CTX_MODE=""
ARG EGEN_CTX_DEFAULT_SPACE_NAME=""
ARG EGEN_CTX_DEFAULT_SITE_NAME=""
ENV EGEN_ENV=production \
    EGEN_ESM_DEFAULT_LOCALE=${EGEN_ESM_DEFAULT_LOCALE} \
    EGEN_PAGE_TITLE=${EGEN_PAGE_TITLE} \
    EGEN_BRAND_DIR=${EGEN_BRAND_DIR} \
    EGEN_PROXY_TARGET=${EGEN_PROXY_TARGET} \
    EGEN_OFFLINE=${EGEN_OFFLINE} \
    EGEN_DEV_NO_AUTH=${EGEN_DEV_NO_AUTH} \
    EGEN_CTX_MODE=${EGEN_CTX_MODE} \
    EGEN_CTX_DEFAULT_SPACE_NAME=${EGEN_CTX_DEFAULT_SPACE_NAME} \
    EGEN_CTX_DEFAULT_SITE_NAME=${EGEN_CTX_DEFAULT_SITE_NAME}

# Le .env racine est exclu du contexte (.dockerignore — il contient des secrets).
# On en régénère un minimal ici : rspack.config.js et apparentés le lisent via
# dotenv à la racine du dépôt. Indispensable car turbo (mode strict) ne transmet
# aux tasks que les variables déclarées dans turbo.json — les autres EGEN_* sont
# filtrées avant d'atteindre rspack. Seules les variables non secrètes transmises
# en build args y figurent ; le reste du .env (clés API, mots de passe) n'entre
# jamais dans l'image.
RUN printf '%s\n' \
    "EGEN_ENV=production" \
    "EGEN_API_URL=${EGEN_API_URL}" \
    "EGEN_SPA_PATH=${EGEN_SPA_PATH}" \
    "EGEN_PUBLIC_PATH=${EGEN_PUBLIC_PATH}" \
    "EGEN_ESM_DEFAULT_LOCALE=\"${EGEN_ESM_DEFAULT_LOCALE}\"" \
    "EGEN_PAGE_TITLE=\"${EGEN_PAGE_TITLE}\"" \
    "EGEN_BRAND_DIR=\"${EGEN_BRAND_DIR}\"" \
    "EGEN_PROXY_TARGET=\"${EGEN_PROXY_TARGET}\"" \
    "EGEN_OFFLINE=\"${EGEN_OFFLINE}\"" \
    "EGEN_DEV_NO_AUTH=\"${EGEN_DEV_NO_AUTH}\"" \
    "EGEN_CTX_MODE=\"${EGEN_CTX_MODE}\"" \
    "EGEN_CTX_DEFAULT_SPACE_NAME=\"${EGEN_CTX_DEFAULT_SPACE_NAME}\"" \
    "EGEN_CTX_DEFAULT_SITE_NAME=\"${EGEN_CTX_DEFAULT_SITE_NAME}\"" \
    > .env

# Apps externes : external-apps.docker.json référence les URL localhost des
# applications hébergées sur la machine (http://localhost:<port>) — injoignables
# depuis un build isolé : docker-compose.yml passe build.network: host pour que
# la synchro de prepare:prod les joigne. Surchargeable en build arg
# (EGEN_EXTERNAL_APPS=external-apps.json pour les URL de production, ou un
# chemin vers un fichier absent pour sauter la synchronisation).
ARG EGEN_EXTERNAL_APPS=external-apps.docker.json
ENV EGEN_EXTERNAL_APPS=/app/${EGEN_EXTERNAL_APPS}

# yarn build:prod (turbo build + précompression) puis yarn prepare:prod
# (validation config runtime + précompression) — le tout avant start:prod.
RUN yarn build:prod && yarn prepare:prod

# ── Assemblage de l'arborescence servie ─────────────────────────────────────
# serve-prod.mjs n'a besoin que de : tools/, branding/, egen-config.json,
# external-apps/, packages/apps/*/(package.json + dist) et le dist du shell.
RUN mkdir -p /prod/packages/apps /prod/packages/shell/esm-app-shell \
 && cp -r tools branding egen-config.json external-apps /prod/ \
 && for app in packages/apps/*/; do \
      name=$(basename "$app"); \
      mkdir -p "/prod/packages/apps/$name"; \
      cp "$app/package.json" "/prod/packages/apps/$name/"; \
      if [ -d "$app/dist" ]; then cp -r "$app/dist" "/prod/packages/apps/$name/"; fi; \
      if [ -f "$app/src/routes.json" ]; then \
        mkdir -p "/prod/packages/apps/$name/src"; \
        cp "$app/src/routes.json" "/prod/packages/apps/$name/src/"; \
      fi; \
    done \
 && cp packages/shell/esm-app-shell/package.json /prod/packages/shell/esm-app-shell/ \
 && cp -r packages/shell/esm-app-shell/dist /prod/packages/shell/esm-app-shell/dist

# ── Stage 2 : runtime ────────────────────────────────────────────────────────
FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080
COPY --from=build /prod .
EXPOSE 8080
USER node
CMD ["node", "--max-old-space-size=256", "tools/serve-prod.mjs"]
