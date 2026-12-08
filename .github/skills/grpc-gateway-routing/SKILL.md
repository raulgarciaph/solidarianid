---
name: grpc-gateway-routing
description: 'Expert skill for wiring gRPC calls through the NestJS API gateway to a microservice. Use when: adding a new gRPC RPC method, creating a new gateway module/resolver, registering a new microservice client, updating proto files, implementing @GrpcMethod controllers, or debugging gRPC routing in SolidarianID. Covers full roundtrip: proto → generated types → ClientsModule → Resolver → microservice handler.'
argument-hint: 'Describe the new RPC operation and which microservice it targets'
---

# gRPC Gateway Routing

## When to Use

- Adding a new query/mutation to the GraphQL API that delegates to a microservice via gRPC
- Registering a new microservice as a gRPC client in the API gateway
- Adding new RPC methods to an existing `.proto` service
- Implementing `@GrpcMethod` handlers on the microservice side
- Debugging gRPC transport, metadata, or status-code errors

---

## Architecture Overview

```
GraphQL Client
     │  (query / mutation)
     ▼
API Gateway (apps/api-gateway/)
  ├── *GatewayModule  →  ClientsModule.registerAsync([{ name: '<PKG>', ... }])
  └── *Resolver       →  @Inject('<PKG>') ClientGrpc
                          .getService<XxxServiceClient>('XxxService')
                          firstValueFrom( service.rpcMethod(payload, metadata?) )
                                  │
                         gRPC over TCP (Transport.GRPC)
                                  │
     ▼
Microservice (apps/<service>/src/)
  ├── main.ts         →  app.connectMicroservice({ transport: Transport.GRPC, ... })
  └── *.grpc.controller.ts  →  @GrpcMethod('XxxService', 'RpcName') handler
```

---

## Full Step-by-Step Procedure

### Step 1 — Define / Update the Proto File

**File:** `libs/proto/src/<service>.proto`

```protobuf
syntax = "proto3";
package <service>;   // e.g. community

service <Service>Service {     // e.g. CommunityService
  rpc <RpcName>(<RequestMsg>) returns (<ResponseMsg>);
}

message <RequestMsg> {
  string field_one = 1;
  // ...
}

message <ResponseMsg> {
  bool success = 1;
  string message = 2;
  // ...
}
```

### Step 2 — Export Package Constants

**File:** `libs/proto/src/index.ts`

Add or verify these three exports exist for the package:

```typescript
export const <SERVICE>_PACKAGE_NAME = '<service>';        // e.g. 'community'
export const <SERVICE>_SERVICE_NAME = '<Service>Service'; // e.g. 'CommunityService'
export const <SERVICE>_PROTO_PATH   = join(__dirname, '<service>.proto');
```

### Step 3 — Generate / Update TypeScript Types

**File:** `libs/proto/src/generated/<service>.ts`

Create or update the generated interfaces. The `Client` interface must mirror the proto service, using `Observable<T>` return types:

```typescript
import { Metadata } from '@grpc/grpc-js';
import { Observable } from 'rxjs';

export interface <RequestMsg> {
  fieldOne: string; // camelCase of proto field_one
}

export interface <ResponseMsg> {
  success: boolean;
  message: string;
}

export interface <Service>ServiceClient {
  <rpcName>(data: <RequestMsg>, metadata?: Metadata): Observable<<ResponseMsg>>;
}
```

Re-export types from `libs/proto/src/index.ts`:

```typescript
export type { <Service>ServiceClient, <RequestMsg>, <ResponseMsg> } from './generated/<service>';
```

### Step 4 — Register the gRPC Client in the Gateway Module

**File:** `apps/api-gateway/src/<feature>-gateway.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { <SERVICE>_PACKAGE_NAME, <SERVICE>_PROTO_PATH } from '@app/proto';
import { <Feature>Resolver } from './<feature>/<feature>.resolver';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: '<SERVICE>_PACKAGE',           // injection token
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            url: configService.get<string>('<SERVICE>_GRPC_URL', 'localhost:<port>'),
            package: <SERVICE>_PACKAGE_NAME,
            protoPath: <SERVICE>_PROTO_PATH,
          },
        }),
      },
    ]),
  ],
  providers: [<Feature>Resolver],
})
export class <Feature>GatewayModule {}
```

Then add the new module to `apps/api-gateway/src/app.module.ts` imports array.

### Step 5 — Write the Resolver (API Gateway → gRPC)

**File:** `apps/api-gateway/src/<feature>/resolvers/<feature>.resolver.ts`

Key rules:

- Implement `OnModuleInit` to initialize the service stub
- Inject with `@Inject('<SERVICE>_PACKAGE')` token (must match module registration)
- Call `client.getService<XxxServiceClient>('<SERVICE>_SERVICE_NAME')` in `onModuleInit`
- Use `firstValueFrom()` to convert the `Observable` returned by gRPC to a `Promise`
- Pass `metadata` (from `@GrpcMeta()`) for authenticated calls that need user context
- Map gRPC status codes to NestJS HTTP exceptions

```typescript
import { Inject, InternalServerErrorException, NotFoundException, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { status } from '@grpc/grpc-js';
import type { Metadata } from '@grpc/grpc-js';
import { GrpcMeta } from '@app/auth';
import { <SERVICE>_SERVICE_NAME } from '@app/proto';
import type { <Service>ServiceClient, <ResponseMsg> } from '@app/proto';
// ... import GraphQL types/inputs

interface GrpcError extends Error { code: number; details: string; }

@Resolver()
export class <Feature>Resolver implements OnModuleInit {
  private <service>Service!: <Service>ServiceClient;

  constructor(
    @Inject('<SERVICE>_PACKAGE') private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.<service>Service =
      this.client.getService<<Service>ServiceClient>(<SERVICE>_SERVICE_NAME);
  }

  @Query(() => <GraphQLReturnType>)
  async <operationName>(
    @Args('input') input: <InputType>,
    @GrpcMeta() metadata: Metadata,   // omit if unauthenticated endpoint
  ): Promise<<GraphQLReturnType>> {
    let result: <ResponseMsg>;
    try {
      result = await firstValueFrom(
        this.<service>Service.<rpcName>({ fieldOne: input.fieldOne }, metadata),
      );
    } catch (error: unknown) {
      const grpcError = error as GrpcError;
      if (grpcError.code === Number(status.NOT_FOUND))
        throw new NotFoundException('Resource not found');
      if (grpcError.code === Number(status.UNAUTHENTICATED))
        throw new UnauthorizedException();
      throw new InternalServerErrorException('gRPC call failed');
    }
    return result; // map to GraphQL type if needed
  }
}
```

### Step 6 — Add `@GrpcMethod` Handler on the Microservice

**File:** `apps/<service>/src/presentation/controllers/<feature>.grpc.controller.ts`

```typescript
import { Controller } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { Metadata, status } from '@grpc/grpc-js';

@Controller()
export class <Feature>GrpcController {
  constructor(private readonly <feature>Service: <Feature>Service) {}

  @GrpcMethod('<Service>Service', '<RpcName>')
  async <rpcName>(data: <RequestMsg>, metadata: Metadata): Promise<<ResponseMsg>> {
    // business logic...
    const result = await this.<feature>Service.doSomething(data);
    if (!result) {
      throw new RpcException({ code: status.NOT_FOUND, message: 'Not found' });
    }
    return { success: true, message: 'OK' };
  }
}
```

Register the controller in the microservice's module and ensure `main.ts` has:

```typescript
app.connectMicroservice<MicroserviceOptions>({
  transport: Transport.GRPC,
  options: {
    url: `0.0.0.0:${process.env.GRPC_PORT ?? <port>}`,
    package: <SERVICE>_PACKAGE_NAME,
    protoPath: <SERVICE>_PROTO_PATH,
  },
});
await app.startAllMicroservices();
```

---

## gRPC Status Code → NestJS Exception Mapping

| `@grpc/grpc-js` `status` code | NestJS Exception                                        |
| ----------------------------- | ------------------------------------------------------- |
| `status.NOT_FOUND`            | `NotFoundException`                                     |
| `status.UNAUTHENTICATED`      | `UnauthorizedException`                                 |
| `status.ALREADY_EXISTS`       | `ConflictException` (or `InternalServerErrorException`) |
| `status.INVALID_ARGUMENT`     | `BadRequestException`                                   |
| `status.PERMISSION_DENIED`    | `ForbiddenException`                                    |
| anything else                 | `InternalServerErrorException`                          |

Always use `Number(status.CODE)` when comparing, as NestJS returns the code as a number.

---

## Metadata / Auth Context

The `GrpcMetadataInterceptor` (registered globally in `app.module.ts`) injects JWT claims into gRPC `Metadata` before forwarding calls. In the resolver, use `@GrpcMeta() metadata: Metadata` decorator to capture and forward it:

```typescript
// In resolver method signature:
async me(@GrpcMeta() metadata: Metadata): Promise<UserType>

// Forwarded to gRPC call:
await firstValueFrom(this.userService.me({}, metadata));

// In microservice @GrpcMethod handler, read with:
const userId = metadata.get('x-user-id')[0]?.toString();
```

---

## Environment Variables

Add to `apps/api-gateway/.env` (and docker-compose if applicable):

```
<SERVICE>_GRPC_URL=localhost:<port>
```

Default fallback in `useFactory`:

```typescript
url: configService.get<string>('<SERVICE>_GRPC_URL', 'localhost:<port>'),
```

---

## Existing Services & Ports Reference

| Service              | Env var          | Default port | Package constant         | Proto             |
| -------------------- | ---------------- | ------------ | ------------------------ | ----------------- |
| `user-service`       | `USER_GRPC_URL`  | `5001`       | `USER_PACKAGE_NAME`      | `user.proto`      |
| `plat-admin-service` | `ADMIN_GRPC_URL` | `5000`       | `ADMIN_PACKAGE_NAME`     | `admin.proto`     |
| `community-service`  | _(add)_          | `5002`       | `COMMUNITY_PACKAGE_NAME` | `community.proto` |

---

## Checklist

- [ ] Proto file updated with new message types and RPC method
- [ ] `libs/proto/src/index.ts` exports constants and types
- [ ] `libs/proto/src/generated/<service>.ts` interface updated
- [ ] Gateway module registers `ClientsModule.registerAsync` with correct token
- [ ] Gateway module added to `app.module.ts`
- [ ] Resolver injects correct token, calls `getService` in `onModuleInit`
- [ ] All gRPC calls wrapped in try/catch with status-code mapping
- [ ] Microservice `@GrpcMethod` handler implemented and registered in its module
- [ ] Microservice `main.ts` calls `connectMicroservice` with correct proto/package
- [ ] Environment variable added to `.env` and docker-compose
