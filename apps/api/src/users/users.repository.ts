import type { UserRole, UserStatus } from "@mengbi/database";

export const USER_REPOSITORY = Symbol("USER_REPOSITORY");

export type AuthUser = {
  id: string;
  phone: string;
  role: UserRole;
  nickname: string | null;
  avatarUrl: string | null;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateUserInput = {
  phone: string;
  role: UserRole;
  nickname: string | null;
};

export type UsersRepository = {
  findByPhone(phone: string): Promise<AuthUser | null>;
  findById(id: string): Promise<AuthUser | null>;
  create(input: CreateUserInput): Promise<AuthUser>;
};

