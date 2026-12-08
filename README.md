# SolidarianID

SolidarianID is a microservices-based platform built with [NestJS](https://nestjs.com) and TypeScript. It enables users to create and join solidarity communities, participate in causes and actions, interact through comments, and manage platform administration — all through a secure, event-driven architecture.

---

## Table of Contents

- [Functionality Summary](#functionality-summary)
- [Microservices](#microservices)
- [Technology Stack](#technology-stack)
- [Environment Variables](#environment-variables)
- [Local Deployment with Docker](#local-deployment-with-docker)
- [Development Scripts](#development-scripts)
- [Running Tests](#running-tests)

---

## Functionality Summary

| Area | Description |
|---|---|
| **Authentication** | JWT-based auth with Google OAuth 2.0 support. Tokens are validated at the API Gateway level. |
| **User Management** | Registration, profile management, icon uploads, and password handling for platform users. |
| **Communities** | Create and manage solidarity communities, including banners, memberships, and social graphs. |
| **Causes & Actions** | Community members can create causes and associated actions to drive collective goals. |
| **Comments** | Users can comment on community content (causes, actions, etc.). |
| **Platform Administration** | Super-admin operations for managing users, communities, and platform-wide settings. |
| **Event Sourcing** | All domain events are durably stored in KurrentDB via a dedicated event-storage service. |
| **Web Frontend** | A server-side rendered web interface (Handlebars) for end-users and admins. |

---

## Microservices

| Service | Directory | HTTP Port | gRPC Port | Responsibilities | Databases |
|---|---|---|---|---|---|
| **api-gateway** | `apps/api-gateway` | `3001` | — | Single entry point for all client requests. Exposes a **GraphQL** API, enforces JWT/Google OAuth authentication, applies rate limiting, and proxies calls to downstream services via gRPC. | — |
| **user-service** | `apps/user-service` | `3002` | `5001` | User registration and profile management, icon storage, password hashing, and session caching. Publishes and consumes domain events via Kafka. | MongoDB, MySQL, Redis |
| **community-service** | `apps/community-service` | `3004` | `5002` | Manages communities, memberships (graph relationships), causes, actions, banners, and comments. Publishes and consumes domain events via Kafka. | MongoDB, Redis, Neo4j |
| **plat-admin-service** | `apps/plat-admin-service` | `3003` | `5003` | Platform administration: manage users and communities from a super-admin perspective. Publishes and consumes domain events via Kafka. | MySQL |
| **event-storage** | `apps/event-storage` | `3006` | — | Consumes all domain events from Kafka and persists them into **KurrentDB** for event sourcing / audit trail. | KurrentDB |
| **frontend** | `apps/frontend` | `3005` | — | Server-side rendered web UI using Handlebars templates. Communicates with other services via their HTTP REST APIs. | — |

> **Shared infrastructure** (Kafka + Zookeeper) is defined in the root `docker-compose.yml` and shared by all services via a Docker overlay network (`solidarian_network`).

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Runtime & Framework** | Node.js, NestJS 11, TypeScript 5 |
| **API** | GraphQL (Apollo Server 4), REST (Express), gRPC (`@grpc/grpc-js`) |
| **Message Bus** | Apache Kafka (via KafkaJS), Zookeeper |
| **Databases** | MongoDB (Mongoose), MySQL 8 (TypeORM), Neo4j 5 (neo4j-driver), KurrentDB |
| **Caching** | Redis (ioredis / `@keyv/redis`) |
| **Authentication** | Passport.js, JWT (`@nestjs/jwt`), Google OAuth 2.0 (`passport-google-oauth20`) |
| **Validation** | `class-validator`, `class-transformer` |
| **Frontend Templating** | Handlebars (`hbs`, `express-handlebars`) |
| **Testing** | Jest, Supertest, Stryker (mutation testing), Cypress (E2E) |
| **Code Quality** | ESLint, Prettier, SonarQube |
| **Containerisation** | Docker, Docker Compose |

---

## Environment Variables

Copy `.env.example` to `.env.development` and fill in the values before running locally.

```bash
cp .env.example .env.development
# Edit .env.development and replace all CHANGE_ME values
```

| Variable | Used by | Description |
|---|---|---|
| `NODE_ENV` | All | Runtime environment (`development` / `production`) |
| `JWT_SECRET` | api-gateway, user-service | Secret key for signing JWT tokens |
| `JWT_EXPIRATION` | api-gateway | JWT token lifetime (e.g. `24h`) |
| `SQL_HOST` | user-service, plat-admin-service | MySQL host |
| `SQL_USER` | user-service, plat-admin-service | MySQL root username |
| `SQL_PASSWORD` | user-service, plat-admin-service | MySQL root password |
| `KAFKA_BROKERS` | All services | Comma-separated list of Kafka broker addresses |
| `MONGO_INITDB_ROOT_USERNAME` | user-service, community-service | MongoDB root username |
| `MONGO_INITDB_ROOT_PASSWORD` | user-service, community-service | MongoDB root password |
| `API_GATEWAY_PORT` | api-gateway | HTTP port for the API Gateway (`3001`) |
| `ADMIN_GRPC_URL` | api-gateway | gRPC address of plat-admin-service |
| `USER_GRPC_URL` | api-gateway | gRPC address of user-service |
| `COMMUNITY_GRPC_URL` | api-gateway | gRPC address of community-service |
| `GOOGLE_CLIENT_ID` | api-gateway | Google OAuth 2.0 client ID |
| `GOOGLE_CLIENT_SECRET` | api-gateway | Google OAuth 2.0 client secret |
| `GOOGLE_CALLBACK_URL` | api-gateway | Google OAuth 2.0 redirect URI |
| `USER_SERVICE_PORT` | user-service | HTTP port (`3002`) |
| `USER_SERVICE_GRPC_PORT` | user-service | gRPC port (`5001`) |
| `USER_SERVICE_MONGO_URI` | user-service | Full MongoDB connection URI |
| `USER_SERVICE_SQL_PORT` | user-service | Exposed MySQL port for user-service (`3307`) |
| `USER_SERVICE_SQL_DB` | user-service | MySQL database name |
| `USER_SERVICE_REDIS_URL` | user-service | Redis connection URL |
| `USER_SERVICE_KAFKA_CLIENT_ID` | user-service | Kafka client identifier |
| `USER_SERVICE_KAFKA_GROUP` | user-service | Kafka consumer group |
| `ADMIN_SERVICE_PORT` | plat-admin-service | HTTP port (`3003`) |
| `ADMIN_SERVICE_GRPC_PORT` | plat-admin-service | gRPC port (`5003`) |
| `ADMIN_SERVICE_SQL_PORT` | plat-admin-service | Exposed MySQL port for admin-service (`3308`) |
| `ADMIN_SERVICE_SQL_DB` | plat-admin-service | MySQL database name |
| `ADMIN_SERVICE_KAFKA_CLIENT_ID` | plat-admin-service | Kafka client identifier |
| `ADMIN_SERVICE_KAFKA_GROUP` | plat-admin-service | Kafka consumer group |
| `COMMUNITY_SERVICE_PORT` | community-service | HTTP port (`3004`) |
| `COMMUNITY_SERVICE_GRPC_PORT` | community-service | gRPC port (`5002`) |
| `COMMUNITY_SERVICE_MONGO_URI` | community-service | Full MongoDB connection URI |
| `COMMUNITY_SERVICE_REDIS_URL` | community-service | Redis connection URL |
| `COMMUNITY_SERVICE_KAFKA_CLIENT_ID` | community-service | Kafka client identifier |
| `COMMUNITY_SERVICE_KAFKA_GROUP` | community-service | Kafka consumer group |
| `NEO4J_URI` | community-service | Neo4j Bolt connection URI |
| `NEO4J_USER` | community-service | Neo4j username |
| `NEO4J_PASSWORD` | community-service | Neo4j password |
| `EVENT_STORAGE_PORT` | event-storage | HTTP port (`3006`) |
| `EVENT_STORE_URL` | event-storage | KurrentDB connection URL |
| `EVENT_STORAGE_KAFKA_CLIENT_ID` | event-storage | Kafka client identifier |
| `EVENT_STORAGE_KAFKA_GROUP` | event-storage | Kafka consumer group |
| `FRONTEND_PORT` | frontend | HTTP port (`3005`) |
| `COMMUNITY_SERVICE_URL` | frontend | Base URL of community-service REST API |
| `ADMIN_SERVICE_URL` | frontend | Base URL of plat-admin-service REST API |
| `USER_SERVICE_URL` | frontend | Base URL of user-service REST API |

### Optional GUI Tools (`.env.gui`)

Used only when launching `docker-compose.gui.yml`:

| Variable | Default | Description |
|---|---|---|
| `PMA_USER` | `root` | phpMyAdmin login username |
| `PMA_PASSWORD` | `root` | phpMyAdmin login password |
| `ME_BASICAUTH_USER` | `admin` | Mongo Express web UI username |
| `ME_BASICAUTH_PASS` | `admin123` | Mongo Express web UI password |
| `ME_MONGO_ADMIN_USER` | `root` | MongoDB username for Mongo Express |
| `ME_MONGO_ADMIN_PASS` | `rootpassword` | MongoDB password for Mongo Express |

---

## Local Deployment with Docker

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine + Docker Compose v2)
- Node.js ≥ 20 and npm (only needed to run services outside Docker)

### 1. Configure environment variables

```bash
cp .env.example .env.development
# Edit .env.development and replace all CHANGE_ME values
```

### 2. Start all infrastructure containers

**On Windows (PowerShell) — recommended:**

```powershell
# Start core infrastructure (Kafka, databases, caches, KurrentDB)
.\start-dockerized.ps1

# Optionally include GUI tools (phpMyAdmin, Mongo Express, RedisInsight)
.\start-dockerized.ps1 -IncludeGui

# Optionally include SonarQube
.\start-dockerized.ps1 -IncludeSonar
```

**On Linux / macOS (manual steps):**

```bash
# 1. Create the shared overlay network
docker network create solidarian_network

# 2. Shared data bus (Kafka + Zookeeper)
docker compose -f docker-compose.yml --env-file .env.development up -d

# 3. Service-specific databases and caches
docker compose -f apps/user-service/docker-compose.yml --env-file .env.development up -d
docker compose -f apps/community-service/docker-compose.yml --env-file .env.development up -d
docker compose -f apps/plat-admin-service/docker-compose.yml --env-file .env.development up -d
docker compose -f apps/event-storage/docker-compose.yml up -d

# 4. (Optional) GUI tools
docker compose -f docker-compose.gui.yml --env-file .env.gui up -d
```

### 3. Install Node.js dependencies

```bash
npm install
```

### 4. Start all NestJS services in watch mode

```bash
npm run start:dev
```

Or start individual services:

```bash
npm run start:dev:api-gateway
npm run start:dev:user
npm run start:dev:community
npm run start:dev:admin
npm run start:dev:event-storage
npm run start:dev:frontend
```

### Exposed Ports

| Service / Tool | URL |
|---|---|
| API Gateway (GraphQL) | http://localhost:3001/graphql |
| User Service | http://localhost:3002 |
| Plat-Admin Service | http://localhost:3003 |
| Community Service | http://localhost:3004 |
| Frontend | http://localhost:3005 |
| Event Storage | http://localhost:3006 |
| KurrentDB UI | http://localhost:2113 |
| Kafka | `localhost:9092` |
| phpMyAdmin *(optional)* | http://localhost:8080 |
| Mongo Express — Users *(optional)* | http://localhost:8081 |
| RedisInsight *(optional)* | http://localhost:8082 |
| Mongo Express — Communities *(optional)* | http://localhost:8083 |
| Neo4j Browser | http://localhost:7474 |

### Stop all containers

```bash
docker compose -f docker-compose.yml down
docker compose -f apps/user-service/docker-compose.yml down
docker compose -f apps/community-service/docker-compose.yml down
docker compose -f apps/plat-admin-service/docker-compose.yml down
docker compose -f apps/event-storage/docker-compose.yml down
```

> To also remove all volumes (wipe data): add `--volumes` to each command above.

---

## Development Scripts

```bash
# Start all services in watch mode (concurrently)
npm run start:dev

# Start a single service in watch mode
npm run start:dev:community
npm run start:dev:user
npm run start:dev:admin
npm run start:dev:api-gateway
npm run start:dev:event-storage
npm run start:dev:frontend

# Build all services
npm run build

# Lint and auto-fix
npm run lint

# Format code
npm run format
```

---

## Running Tests

```bash
# Unit tests
npm run test

# Unit tests in watch mode
npm run test:watch

# Test coverage report
npm run test:cov
```
