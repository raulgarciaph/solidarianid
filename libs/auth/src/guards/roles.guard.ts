import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { GqlExecutionContext } from '@nestjs/graphql';

export interface AuthenticatedUser {
  roles?: string[];
  [key: string]: unknown;
}

export interface AuthenticateRequest extends Request {
  user?: {
    roles?: string[];
    [key: string]: unknown;
  };
}

export interface GraphQLContext {
  req: AuthenticateRequest;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles) {
      return true;
    }

    let user: AuthenticatedUser | undefined;

    if (context.getType() === 'http') {
      const request = context.switchToHttp().getRequest<AuthenticateRequest>();
      user = request.user;
    } else if (context.getType<string>() === 'graphql') {
      const ctx = GqlExecutionContext.create(context);
      const graphqlcontext = ctx.getContext<GraphQLContext>();
      user = graphqlcontext.req.user;
    }

    if (!user || !user.roles) {
      return false;
    }

    return requiredRoles.some((role) => user?.roles?.includes(role));
  }
}
