# Multi-stage build for lightweight, patched, non-root Nginx image
FROM node:22-alpine AS builder

WORKDIR /build
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM alpine:3.24 AS runtime

RUN apk upgrade --no-cache \
    && apk add --no-cache nginx wget \
    && addgroup -g 101 -S nginx-app || true \
    && adduser -u 101 -D -S -G nginx-app nginx-app || true \
    && mkdir -p /var/cache/nginx /var/log/nginx /var/lib/nginx/tmp /run/nginx /etc/nginx/http.d \
    && chown -R 101:101 /var/cache/nginx /var/log/nginx /var/lib/nginx /run/nginx /etc/nginx/http.d \
    && sed -i 's|pid .*;|pid /tmp/nginx.pid;|g' /etc/nginx/nginx.conf \
    && sed -i 's|^user .*;||g' /etc/nginx/nginx.conf

COPY nginx.conf /etc/nginx/http.d/default.conf
COPY --from=builder --chown=101:101 /build/dist /usr/share/nginx/html

USER 101
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
