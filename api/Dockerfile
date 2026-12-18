# --- Faza 1: build ---
FROM node:20-bookworm-slim AS build
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build

# --- Faza 2: runtime ---
FROM node:20-bookworm-slim AS runtime
WORKDIR /app

# Puppeteer treba Chromium i sistemske biblioteke za PDF izvoz
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    fonts-liberation \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

COPY package*.json ./
RUN npm install --omit=dev

COPY --from=build /app/dist ./dist
COPY --from=build /app/src ./src
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY prisma ./prisma
COPY tsconfig.json ./

EXPOSE 3001

# Pokušaj primijeniti migracije, ali NE ruši start ako migrate zakaže (npr. preko
# pooled/PgBouncer veze) - migracije su već primijenjene, pa API svakako kreće.
# Seed se NE pokreće u produkciji (ima demo podatke/demo nalog).
CMD ["sh", "-c", "npx prisma migrate deploy || echo 'migrate deploy preskočen (nastavljam start)'; node dist/main.js"]
