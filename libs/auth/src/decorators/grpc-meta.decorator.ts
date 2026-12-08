import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Metadata } from '@grpc/grpc-js';
import { IAuthRequest } from '../interfaces/auth-request.interface';

export const GrpcMeta = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): Metadata | undefined => {
    const type = ctx.getType<'http' | 'graphql' | 'rpc'>();

    if (type === 'http') {
      return ctx.switchToHttp().getRequest<IAuthRequest>().grpcMetadata;
    }

    if (type === 'graphql') {
      return GqlExecutionContext.create(ctx).getContext<{ req: IAuthRequest }>()
        .req.grpcMetadata;
    }

    return undefined;
  },
);
