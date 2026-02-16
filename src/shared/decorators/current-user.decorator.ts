import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface JwtUserPayload {
  userId: string;
  email: string;
  role: string;
}

/**
 * @CurrentUser() decorator — req.user'dan typed user objesi çeker.
 * JWT strategy validate() tarafından set edilen payload'ı döner.
 */
export const CurrentUser = createParamDecorator(
  (data: keyof JwtUserPayload | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user: JwtUserPayload }>();
    const user = request.user;

    if (data) {
      return user[data];
    }

    return user;
  },
);
