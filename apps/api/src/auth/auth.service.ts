import { BadRequestException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { MOCK_CODE } from "./auth.constants";
import { USER_REPOSITORY, type AuthUser, type UsersRepository } from "../users/users.repository";

type LoginInput = {
  phone?: string;
  code?: string;
  role?: AuthUser["role"];
  nickname?: string;
};

type JwtPayload = {
  sub: string;
  phone: string;
  role: AuthUser["role"];
};

const roles = ["student", "coach", "admin"] as const;

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly usersRepository: UsersRepository,
    @Inject(JwtService) private readonly jwtService: JwtService
  ) {}

  requestMockCode(phone?: string) {
    const normalizedPhone = this.normalizePhone(phone);

    return {
      phone: normalizedPhone,
      code: MOCK_CODE,
      expiresInSeconds: 300
    };
  }

  async login(input: LoginInput) {
    const phone = this.normalizePhone(input.phone);

    if (input.code !== MOCK_CODE) {
      throw new UnauthorizedException("验证码错误");
    }

    const role = this.normalizeRole(input.role);
    const existingUser = await this.usersRepository.findByPhone(phone);

    if (!existingUser && role === "admin") {
      throw new BadRequestException("管理员账号只能通过 seed 或后台初始化创建");
    }

    const user =
      existingUser ??
      (await this.usersRepository.create({
        phone,
        role,
        nickname: input.nickname ?? null
      }));

    const accessToken = await this.signToken(user);

    return {
      accessToken,
      user
    };
  }

  async validateToken(token: string) {
    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException("登录态无效或已过期");
    }

    const user = await this.usersRepository.findById(payload.sub);

    if (!user || user.status !== "active") {
      throw new UnauthorizedException("用户不存在或已被禁用");
    }

    return user;
  }

  private async signToken(user: AuthUser) {
    return this.jwtService.signAsync({
      sub: user.id,
      phone: user.phone,
      role: user.role
    } satisfies JwtPayload);
  }

  private normalizePhone(phone?: string) {
    const value = phone?.trim();

    if (!value) {
      throw new BadRequestException("手机号不能为空");
    }

    if (!/^[0-9+\-\s]{6,30}$/.test(value)) {
      throw new BadRequestException("手机号格式不正确");
    }

    return value;
  }

  private normalizeRole(role?: AuthUser["role"]) {
    if (!role) {
      return "student";
    }

    if (!roles.includes(role)) {
      throw new BadRequestException("用户角色不正确");
    }

    return role;
  }
}
