FROM node:22-bookworm-slim AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22-bookworm-slim AS backend-deps
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev

FROM mongo:7.0
COPY --from=frontend-build /usr/local/bin/node /usr/local/bin/node

WORKDIR /app
COPY backend/ ./backend/
COPY --from=backend-deps /app/backend/node_modules ./backend/node_modules
COPY --from=frontend-build /app/frontend/dist ./frontend/dist
COPY docker-entrypoint.sh /usr/local/bin/shopping-entrypoint.sh
RUN chmod +x /usr/local/bin/shopping-entrypoint.sh \
    && mkdir -p /data/db /var/log \
    && chown -R mongodb:mongodb /data/db /var/log /app

ENV PORT=3000 \
    MONGO_URI=mongodb://127.0.0.1:27017/shopping \
    NODE_ENV=production
EXPOSE 3000
VOLUME ["/data/db"]
USER mongodb
ENTRYPOINT ["/usr/local/bin/shopping-entrypoint.sh"]
