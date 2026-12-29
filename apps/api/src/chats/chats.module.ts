import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { ChatsController } from "./chats.controller";
import { CHATS_REPOSITORY } from "./chats.repository";
import { ChatsService } from "./chats.service";
import { PrismaChatsRepository } from "./prisma-chats.repository";

@Module({
  imports: [DatabaseModule],
  controllers: [ChatsController],
  providers: [
    ChatsService,
    {
      provide: CHATS_REPOSITORY,
      useClass: PrismaChatsRepository
    }
  ],
  exports: [ChatsService, CHATS_REPOSITORY]
})
export class ChatsModule {}
