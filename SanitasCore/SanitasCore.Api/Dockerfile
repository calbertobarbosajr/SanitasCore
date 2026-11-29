
# ==========================================
# ETAPA 1: INSTALAÇÃO DAS DEPENDÊNCIAS
# ==========================================

FROM node:22-alpine AS deps

WORKDIR /app

COPY package*.json ./

RUN npm ci


# ==========================================
# ETAPA 2: COMPILAÇÃO DO TYPESCRIPT
# ==========================================

FROM node:22-alpine AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules

COPY . .

RUN npm run build


# ==========================================
# ETAPA 3: IMAGEM FINAL DE PRODUÇÃO
# ==========================================

FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./

RUN npm ci --omit=dev \
    && npm cache clean --force

COPY --from=builder /app/dist ./dist

COPY --from=builder /app/drizzle ./drizzle

COPY --from=builder /app/drizzle.config.ts ./drizzle.config.ts

USER node

EXPOSE 3001

CMD ["node", "dist/index.js"]
