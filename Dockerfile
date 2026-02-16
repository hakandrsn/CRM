# ============================================
# ERP API Service - Multi-Stage Dockerfile
# ============================================

# Stage 1: Dependencies
FROM node:20-alpine AS deps

WORKDIR /app

# Sadece dependency dosyalarını kopyala (cache için)
COPY package.json yarn.lock* ./

# Dependencies yükle
RUN yarn install --frozen-lockfile --production=false

# ============================================
# Stage 2: Builder
FROM node:20-alpine AS builder

WORKDIR /app

# Dependencies'i deps stage'den kopyala
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# TypeScript build
RUN yarn build

# Production dependencies için temiz kurulum
RUN yarn install --frozen-lockfile --production=true && yarn cache clean

# ============================================
# Stage 3: Production Runner
FROM node:20-alpine AS runner

WORKDIR /app

# Güvenlik: root olmayan kullanıcı
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

# Sadece gerekli dosyaları kopyala
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/package.json ./package.json

# Environment
ENV NODE_ENV=production
ENV APP_PORT=3000

# Kullanıcıyı değiştir
USER nestjs

# Port expose
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

# Uygulamayı başlat
CMD ["node", "dist/main.js"]
