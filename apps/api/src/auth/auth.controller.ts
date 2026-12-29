import { Body, Controller, Get, Inject, Post } from "@nestjs/common";
import { CurrentUser } from "./current-user.decorator";
import { Public } from "./public.decorator";
import { AuthService } from "./auth.service";
import type { AuthUser } from "../users/users.repository";

type MockCodeRequest = {
  phone?: string;
};

type LoginRequest = {
  phone?: string;
  code?: string;
  role?: AuthUser["role"];
  nickname?: string;
};

@Controller("auth")
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Public()
  @Post("mock-code")
  requestMockCode(@Body() body: MockCodeRequest) {
    return this.authService.requestMockCode(body.phone);
  }

  @Public()
  @Post("login")
  login(@Body() body: LoginRequest) {
    return this.authService.login(body);
  }

  @Get("me")
  me(@CurrentUser() user: AuthUser) {
    return { user };
  }

  @Post("logout")
  logout() {
    return { success: true };
  }
}
