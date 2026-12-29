import { Body, Controller, Get, Inject, Param, Post } from "@nestjs/common";
import { CurrentUser } from "../auth/current-user.decorator";
import { Roles } from "../auth/roles.decorator";
import type { AuthUser } from "../users/users.repository";
import { ChatsService, type CreateChatInput, type CreateChatMessageInput } from "./chats.service";

@Controller("chats")
export class ChatsController {
  constructor(@Inject(ChatsService) private readonly chatsService: ChatsService) {}

  @Roles("student")
  @Post()
  createChat(@CurrentUser() user: AuthUser, @Body() body: CreateChatInput) {
    return this.chatsService.createChat(user, body);
  }

  @Roles("student", "coach")
  @Get()
  listChats(@CurrentUser() user: AuthUser) {
    return this.chatsService.listChats(user);
  }

  @Roles("student", "coach")
  @Get(":id/messages")
  listMessages(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.chatsService.listMessages(user, id);
  }

  @Roles("student", "coach")
  @Post(":id/messages")
  sendMessage(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: CreateChatMessageInput) {
    return this.chatsService.sendMessage(user, id, body);
  }
}
