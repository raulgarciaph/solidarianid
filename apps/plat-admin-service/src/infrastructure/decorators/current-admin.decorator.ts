import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AdminAuthData {
  id: string;
  email: string;
  fullName: string;
}

interface RequestWithUser {
  user: AdminAuthData;
}

export const CurrentAdmin = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();
    return request.user;
  },
);
