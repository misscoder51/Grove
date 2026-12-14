import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { AuthService } from "../../modules/auth/auth.service.js";
import { ALLOW_ANONYMOUS_KEY } from "../decorators/allow-anonymous.decorator.js";
import type { AuthenticatedUser } from "../decorators/current-user.decorator.js";

@Injectable()
export class BetterAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(ALLOW_ANONYMOUS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>();

    const session = await this.authService.getSessionFromHeaders(request.headers);
    if (!session?.user) {
      throw new UnauthorizedException({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    const userRecord = session.user as typeof session.user & { deletedAt?: Date | null };
    if (userRecord.deletedAt) {
      throw new UnauthorizedException({
        code: "ACCOUNT_DELETED",
        message: "Account is scheduled for deletion",
      });
    }

    request.user = {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
    };

    return true;
  }
}
