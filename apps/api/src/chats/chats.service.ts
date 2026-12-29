import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { AuthUser } from "../users/users.repository";
import { CHATS_REPOSITORY, type ChatSessionDto, type ChatsRepository } from "./chats.repository";

export type CreateChatInput = {
  coachId?: string;
};

export type CreateChatMessageInput = {
  content?: string;
};

@Injectable()
export class ChatsService {
  constructor(@Inject(CHATS_REPOSITORY) private readonly chatsRepository: ChatsRepository) {}

  async createChat(user: AuthUser, input: CreateChatInput) {
    if (user.role !== "student") {
      throw new ForbiddenException("第一版只允许学员主动创建聊天会话");
    }

    const coachId = this.requiredString(input.coachId, "教练 ID 不能为空");
    const coach = await this.chatsRepository.findPublicCoachById(coachId);

    if (!coach) {
      throw new BadRequestException("只能和已审核且在线展示的教练创建会话");
    }

    const existing = await this.chatsRepository.findSessionByParticipants(user.id, coach.id);

    if (existing) {
      return existing;
    }

    return this.chatsRepository.createSession(user.id, coach.id);
  }

  async listChats(user: AuthUser) {
    this.ensureChatRole(user);
    return this.chatsRepository.listSessionsForUser(user.id, user.role);
  }

  async listMessages(user: AuthUser, sessionId: string) {
    const session = await this.ensureParticipant(user, sessionId);
    return this.chatsRepository.listMessages(session.id);
  }

  async sendMessage(user: AuthUser, sessionId: string, input: CreateChatMessageInput) {
    const session = await this.ensureParticipant(user, sessionId);
    const content = this.requiredString(input.content, "消息内容不能为空");
    return this.chatsRepository.createTextMessage(session.id, user.id, content);
  }

  private ensureChatRole(user: AuthUser) {
    if (user.role !== "student" && user.role !== "coach") {
      throw new ForbiddenException("只有学员和教练可以访问聊天");
    }
  }

  private async ensureParticipant(user: AuthUser, sessionId: string): Promise<ChatSessionDto> {
    this.ensureChatRole(user);
    const session = await this.chatsRepository.findSessionById(sessionId);

    if (!session) {
      throw new NotFoundException("聊天会话不存在");
    }

    const isStudent = session.studentId === user.id;
    const isCoach = session.coach.userId === user.id;

    if (!isStudent && !isCoach) {
      throw new ForbiddenException("只能访问自己参与的聊天会话");
    }

    return session;
  }

  private requiredString(value: string | undefined, message: string) {
    const normalized = value?.trim();

    if (!normalized) {
      throw new BadRequestException(message);
    }

    return normalized;
  }
}
