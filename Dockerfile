# Stage 1: Build React App
FROM node:20 AS frontend-build
ARG FRONTEND_ENV
ENV FRONTEND_ENV=${FRONTEND_ENV}
WORKDIR /app

# 1. Сначала только манифесты — слой кэшируется, пока не меняются зависимости
COPY frontend/package.json frontend/yarn.lock ./
RUN yarn install --frozen-lockfile

# 2. Потом исходники — инвалидируют кэш только при изменении кода
COPY frontend/ /app/

# 3. .env и сборка
RUN rm -f /app/.env && touch /app/.env
RUN echo "${FRONTEND_ENV}" | tr ',' '\n' > /app/.env
RUN cat /app/.env
RUN yarn build

# Stage 2: Install Python Backend
FROM python:3.11-slim as backend
WORKDIR /app

# 1. Сначала requirements — кэшируется, пока не меняются зависимости
COPY backend/requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

# 2. Потом код бэкенда
COPY backend/ /app/
RUN rm -f /app/.env

# Stage 3: Final Image
FROM nginx:stable-alpine
# Copy built frontend
COPY --from=frontend-build /app/build /usr/share/nginx/html
# Copy backend
COPY --from=backend /app /backend
# Copy nginx config
COPY nginx.conf /etc/nginx/nginx.conf
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Install Python and dependencies
RUN apk add --no-cache python3 py3-pip \
    && pip3 install --break-system-packages -r /backend/requirements.txt

# Add env variables if needed
ENV PYTHONUNBUFFERED=1

# Start both services: Uvicorn and Nginx
CMD ["/entrypoint.sh"]
