# Static build of the site, served by nginx (Fly.io).
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG PUBLIC_FORM_ENDPOINT=""
ARG SITE_URL="https://voobolympiad.fly.dev"
ARG BUILD_ID="fly"
ARG CANONICAL_SITE="https://voobolympiad.fly.dev"
ENV PUBLIC_FORM_ENDPOINT=$PUBLIC_FORM_ENDPOINT \
    SITE_URL=$SITE_URL \
    BASE_PATH=/ \
    GITHUB_SHA=$BUILD_ID \
    CANONICAL_SITE=$CANONICAL_SITE
RUN npm test && npm run build && npm run test:dist

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build --chmod=a+rX /app/dist /usr/share/nginx/html
EXPOSE 8080
