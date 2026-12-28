# ---------- 1-bosqich: frontend'ni yig'ish ----------
FROM node:22-bookworm-slim AS web
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend ./
RUN npm run build

# ---------- 2-bosqich: backend'ni yig'ish ----------
FROM node:22-bookworm-slim AS api
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend ./
RUN npx prisma generate && npm run build

# ---------- 3-bosqich: ishchi tasvir ----------
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app/backend
ENV NODE_ENV=production \
    PORT=4000 \
    WEB_DIR=/app/frontend/dist \
    UPLOAD_DIR=/data/uploads
COPY --from=api /app/backend ./
COPY --from=web /app/frontend/dist /app/frontend/dist
RUN mkdir -p /data/uploads && chown -R node:node /data /app
USER node
EXPOSE 4000
# Avval baza o'zgarishlarini qo'llaydi, keyin serverni yoqadi
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
