FROM node:20-alpine

WORKDIR /app

# Install backend deps first for better layer caching.
COPY backend/package.json backend/package-lock.json* ./
RUN npm install

# Copy backend source and the shared SQL migrations/seeds.
COPY backend/. .
COPY database ./database

RUN npm run build
RUN chmod +x entrypoint.sh

ENV NODE_ENV=production
EXPOSE 4000

ENTRYPOINT ["./entrypoint.sh"]
