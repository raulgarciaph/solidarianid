import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { ICurrentUser } from '../interfaces/current-user.interface';
import { UserRole } from '../enums/role.enum';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Metadata } from '@grpc/grpc-js';
import { Request } from 'express';

export interface IAuthRequest extends Request {
  user?: ICurrentUser;
}

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): ICurrentUser | null => {
    // Identifica en qué entorno se esta ejecutando la petición
    const contextType = ctx.getType<'http' | 'rpc' | 'graphql'>();

    // HTTP
    if (contextType === 'http') {
      const request = ctx.switchToHttp().getRequest<IAuthRequest>();
      return request.user ?? null;
    }

    // GraphQL
    if (contextType === 'graphql') {
      const gqlCtx = GqlExecutionContext.create(ctx);
      const context = gqlCtx.getContext<{ req: { user?: ICurrentUser } }>();
      return (context.req.user as ICurrentUser) || null;
    }

    // gRPC Microservicios
    if (contextType === 'rpc') {
      const metadata = ctx.switchToRpc().getContext<Metadata>();

      const sub = metadata.get('x-user-id')[0];
      const email = metadata.get('x-user-email')[0];
      const rolesStr = metadata.get('x-user-roles')[0];

      if (sub) {
        return {
          sub: String(sub),
          email: email ? String(email) : '',
          roles: rolesStr ? JSON.parse(String(rolesStr)) : [],
        };
      }
    }

    // Usuario no autenticado
    return null;
  },
);
