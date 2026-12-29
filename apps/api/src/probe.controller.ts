import { Controller, Get } from "@nestjs/common";
import { Roles } from "./auth/roles.decorator";

@Controller()
export class ProbeController {
  @Get("protected")
  protected() {
    return { ok: true, scope: "authenticated" };
  }

  @Roles("admin")
  @Get("admin/protected")
  adminProtected() {
    return { ok: true, scope: "admin" };
  }

  @Roles("coach")
  @Get("coach/protected")
  coachProtected() {
    return { ok: true, scope: "coach" };
  }

  @Roles("student")
  @Get("student/protected")
  studentProtected() {
    return { ok: true, scope: "student" };
  }
}

