import { Metadata } from '@grpc/grpc-js';
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Observable } from 'rxjs';
import { IAuthRequest } from '../interfaces/auth-request.interface';
import { ICurrentUser } from '../interfaces/current-user.interface';

@Injectable()
export class GrpcMetadataInterceptor implements NestInterceptor {
  intercept(
    context: ExecutionContext,
    next: CallHandler<unknown>,
  ): Observable<unknown> {
    const contextType = context.getType<'http' | 'graphql' | 'rpc'>();

    if (contextType === 'rpc') {
      return next.handle();
    }

    let req: IAuthRequest;

    if (contextType === 'http') {
      req = context.switchToHttp().getRequest<IAuthRequest>();
    } else if (contextType === 'graphql') {
      const gqlCtx = GqlExecutionContext.create(context);
      req = gqlCtx.getContext<{ req: IAuthRequest }>().req;
    } else {
      return next.handle();
    }

    if (req?.user) {
      const user: ICurrentUser = req.user;
      const metadata = new Metadata();

      metadata.add('x-user-id', user.sub);
      metadata.add('x-user-email', user.email);
      metadata.add('x-user-roles', JSON.stringify(user.roles));

      req.grpcMetadata = metadata;
    }

    return next.handle();
  }
}
