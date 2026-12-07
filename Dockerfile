# ---- build stage ----
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Vite outputs "dist", Create React App outputs "build"; support both
RUN npm run build && mkdir -p /out && (cp -r dist/. /out/ 2>/dev/null || cp -r build/. /out/)

# ---- serve stage ----
FROM nginx:alpine
COPY --from=build /out /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost/health || exit 1
