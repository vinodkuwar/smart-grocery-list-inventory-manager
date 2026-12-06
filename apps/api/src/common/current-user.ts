import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export type AuthenticatedUser = { userId: string; email: string };

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser =>
    context.switchToHttp().getRequest().user as AuthenticatedUser,
);
