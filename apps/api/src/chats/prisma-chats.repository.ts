import { Inject, Injectable } from "@nestjs/common";
import type { Prisma, UserRole } from "@mengbi/database";
import { PrismaService } from "../database/prisma.service";
import type {
  ChatMessageDto,
  ChatsRepository,
  ChatSessionDto,
  PublicChatCoachDto
} from "./chats.repository";

const chatUserSelect = {
  id: true,
  phone: true,
  role: true,
  nickname: true,
  avatarUrl: true
} satisfies Prisma.UserSelect;

const chatSessionInclude = {
  student: {
    select: chatUserSelect
  },
  coach: {
    select: {
      id: true,
      userId: true,
      displayName: true,
      level: true,
      user: {
        select: chatUserSelect
      }
    }
  }
} satisfies Prisma.ChatSessionInclude;

const chatMessageInclude = {
  sender: {
    select: chatUserSelect
  }
} satisfies Prisma.ChatMessageInclude;

@Injectable()
export class PrismaChatsRepository implements ChatsRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findPublicCoachById(coachId: string): Promise<PublicChatCoachDto | null> {
    return this.prisma.coachProfile.findFirst({
      where: {
        id: coachId,
        deletedAt: null,
        verificationStatus: "approved",
        status: "online"
      },
      select: {
        id: true,
        userId: true,
        displayName: true,
        verificationStatus: true,
        status: true
      }
    }) as Promise<PublicChatCoachDto | null>;
  }

  findSessionByParticipants(studentId: string, coachId: string): Promise<ChatSessionDto | null> {
    return this.prisma.chatSession.findFirst({
      where: {
        studentId,
        coachId,
        deletedAt: null
      },
      include: chatSessionInclude
    });
  }

  createSession(studentId: string, coachId: string): Promise<ChatSessionDto> {
    return this.prisma.chatSession.create({
      data: {
        studentId,
        coachId
      },
      include: chatSessionInclude
    });
  }

  listSessionsForUser(userId: string, role: UserRole): Promise<ChatSessionDto[]> {
    const where: Prisma.ChatSessionWhereInput = {
      deletedAt: null
    };

    if (role === "student") {
      where.studentId = userId;
    } else if (role === "coach") {
      where.coach = {
        userId
      };
    } else {
      where.id = "__never__";
    }

    return this.prisma.chatSession.findMany({
      where,
      include: chatSessionInclude,
      orderBy: [{ lastMessageAt: "desc" }, { updatedAt: "desc" }]
    });
  }

  findSessionById(id: string): Promise<ChatSessionDto | null> {
    return this.prisma.chatSession.findFirst({
      where: {
        id,
        deletedAt: null
      },
      include: chatSessionInclude
    });
  }

  listMessages(sessionId: string): Promise<ChatMessageDto[]> {
    return this.prisma.chatMessage.findMany({
      where: {
        sessionId,
        deletedAt: null
      },
      include: chatMessageInclude,
      orderBy: {
        createdAt: "asc"
      }
    });
  }

  async createTextMessage(sessionId: string, senderId: string, content: string): Promise<ChatMessageDto> {
    return this.prisma.$transaction(async (tx) => {
      const message = await tx.chatMessage.create({
        data: {
          sessionId,
          senderId,
          messageType: "text",
          content
        },
        include: chatMessageInclude
      });

      await tx.chatSession.update({
        where: {
          id: sessionId
        },
        data: {
          lastMessage: content,
          lastMessageAt: message.createdAt
        }
      });

      return message;
    });
  }
}
