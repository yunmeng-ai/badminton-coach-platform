import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import type { AuthUser, CreateUserInput, UsersRepository } from "./users.repository";

@Injectable()
export class PrismaUsersRepository implements UsersRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findByPhone(phone: string): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({
      where: { phone },
      select: authUserSelect
    });
  }

  findById(id: string): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: authUserSelect
    });
  }

  create(input: CreateUserInput): Promise<AuthUser> {
    return this.prisma.user.create({
      data: {
        phone: input.phone,
        role: input.role,
        nickname: input.nickname
      },
      select: authUserSelect
    });
  }
}

const authUserSelect = {
  id: true,
  phone: true,
  role: true,
  nickname: true,
  avatarUrl: true,
  status: true,
  createdAt: true,
  updatedAt: true
} as const;
