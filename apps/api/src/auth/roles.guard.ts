import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "./roles.decorator";
import type { AuthUser } from "../users/users.repository";

type RequestWithUser = {
  user?: AuthUser;
  url?: string;
  originalUrl?: string;
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const roles = this.reflector.getAllAndOverride<AuthUser["role"][]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    const requiredRoles = roles?.length ? roles : this.inferRolesFromPath(context);

    if (!requiredRoles.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();

    if (!request.user || !requiredRoles.includes(request.user.role)) {
      throw new ForbiddenException("当前角色无权访问该资源");
    }

    return true;
  }

  private inferRolesFromPath(context: ExecutionContext): AuthUser["role"][] {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const path = request.originalUrl ?? request.url ?? "";

    if (path.startsWith("/api/admin/")) {
      return ["admin"];
    }

    if (path.startsWith("/api/coach/")) {
      return ["coach"];
    }

    if (path.startsWith("/api/student/")) {
      return ["student"];
    }

    return [];
  }
}
