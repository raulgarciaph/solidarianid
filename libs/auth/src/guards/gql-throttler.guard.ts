import { ExecutionContext, Injectable } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Request, Response } from 'express';

interface GraphQLContext {
  req?: Request;
}

const noOpRes = {
  header: (): void => {},
  setHeader: (): void => {},
};

@Injectable()
export class GqlThrottlerGuard extends ThrottlerGuard {
  // graphql-ws subscription contexts have no HTTP req — skip throttling entirely
  canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType<'http' | 'graphql' | 'rpc'>() === 'graphql') {
      const gqlCtx = GqlExecutionContext.create(context);
      const ctx = gqlCtx.getContext<GraphQLContext>();
      if (!ctx.req) {
        return Promise.resolve(true);
      }
    }

    return super.canActivate(context);
  }

  protected getRequestResponse(context: ExecutionContext): {
    req: Record<string, any>;
    res: Record<string, any>;
  } {
    const contextType = context.getType<'http' | 'graphql' | 'rpc'>();

    if (contextType === 'http') {
      const http = context.switchToHttp();
      return { req: http.getRequest(), res: http.getResponse() };
    }

    if (contextType === 'graphql') {
      const gqlCtx = GqlExecutionContext.create(context);
      const { req } = gqlCtx.getContext<GraphQLContext>();
      // req.res may be absent in graphql-ws subscription contexts — fall back to no-op stubs
      const res: Response | typeof noOpRes = req?.res ?? noOpRes;
      return { req: req ?? {}, res };
    }

    // rpc or unknown — return no-op stubs so throttler header calls don't crash
    return { req: {}, res: noOpRes };
  }
}
