import { randomBytes } from "node:crypto";
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { JWT_EXPIRES_IN } from "./auth.constants";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { RolesGuard } from "./roles.guard";
import { DatabaseModule } from "../database/database.module";
import { PrismaUsersRepository } from "../users/prisma-users.repository";
import { USER_REPOSITORY } from "../users/users.repository";

@Module({
  imports: [
    DatabaseModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || randomBytes(32).toString("hex"),
      signOptions: {
        expiresIn: JWT_EXPIRES_IN
      }
    })
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      provide: USER_REPOSITORY,
      useClass: PrismaUsersRepository
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard
    }
  ],
  exports: [AuthService, USER_REPOSITORY]
})
export class AuthModule {}

