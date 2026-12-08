# Build stage
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
COPY nest-cli.json tsconfig*.json ./

RUN npm install --legacy-peer-deps

COPY . .

RUN npm run build -- plat-admin-service

# Production stage
FROM node:20-alpine AS production

WORKDIR /usr/src/app

COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/package.json ./package.json

EXPOSE 3001

CMD ["node", "dist/apps/plat-admin-service/main"]