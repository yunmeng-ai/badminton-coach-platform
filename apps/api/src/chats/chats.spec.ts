import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { USER_REPOSITORY, type AuthUser, type CreateUserInput, type UsersRepository } from "../users/users.repository";
import {
  CHATS_REPOSITORY,
  type ChatMessageDto,
  type ChatsRepository,
  type ChatSessionDto,
  type ChatUserDto,
  type PublicChatCoachDto
} from "./chats.repository";

class InMemoryUsersRepository implements UsersRepository {
  private readonly users = new Map<string, AuthUser>();

  async findByPhone(phone: string) {
    return [...this.users.values()].find((user) => user.phone === phone) ?? null;
  }

  async findById(id: string) {
    return this.users.get(id) ?? null;
  }

  async create(input: CreateUserInput) {
    const now = new Date();
    const user: AuthUser = {
      id: `user_${this.users.size + 1}`,
      phone: input.phone,
      role: input.role,
      nickname: input.nickname,
      avatarUrl: null,
      status: "active",
      createdAt: now,
      updatedAt: now
    };

    this.users.set(user.id, user);
    return user;
  }
}

class InMemoryChatsRepository implements ChatsRepository {
  private readonly coaches = new Map<string, PublicChatCoachDto>([
    [
      "coach_approved",
      {
        id: "coach_approved",
        userId: "user_3",
        displayName: "已上线教练",
        verificationStatus: "approved",
        status: "online"
      }
    ],
    [
      "coach_pending",
      {
        id: "coach_pending",
        userId: "user_4",
        displayName: "未审核教练",
        verificationStatus: "approved",
        status: "online"
      }
    ]
  ]);
  private readonly sessions = new Map<string, ChatSessionDto>();
  private readonly messages = new Map<string, ChatMessageDto[]>();
  private sessionCount = 0;
  private messageCount = 0;

  constructor(private readonly usersRepository: InMemoryUsersRepository) {}

  async findPublicCoachById(coachId: string) {
    if (coachId === "coach_pending") {
      return null;
    }

    return this.coaches.get(coachId) ?? null;
  }

  async findSessionByParticipants(studentId: string, coachId: string) {
    return [...this.sessions.values()].find((session) => session.studentId === studentId && session.coachId === coachId) ?? null;
  }

  async createSession(studentId: string, coachId: string) {
    const now = new Date();
    const coach = this.requiredCoach(coachId);
    const session: ChatSessionDto = {
      id: `chat_${++this.sessionCount}`,
      studentId,
      student: await this.requiredUser(studentId),
      coachId,
      coach: {
        id: coach.id,
        userId: coach.userId,
        displayName: coach.displayName,
        level: "L2",
        user: await this.requiredUser(coach.userId)
      },
      lastMessage: null,
      lastMessageAt: null,
      createdAt: now,
      updatedAt: now
    };

    this.sessions.set(session.id, session);
    this.messages.set(session.id, []);
    return session;
  }

  async listSessionsForUser(userId: string, role: AuthUser["role"]) {
    return [...this.sessions.values()].filter((session) => {
      if (role === "student") {
        return session.studentId === userId;
      }

      if (role === "coach") {
        return session.coach.userId === userId;
      }

      return false;
    });
  }

  async findSessionById(id: string) {
    return this.sessions.get(id) ?? null;
  }

  async listMessages(sessionId: string) {
    return this.messages.get(sessionId) ?? [];
  }

  async createTextMessage(sessionId: string, senderId: string, content: string) {
    const session = this.sessions.get(sessionId);

    if (!session) {
      throw new Error("session not found");
    }

    const now = new Date();
    const message: ChatMessageDto = {
      id: `message_${++this.messageCount}`,
      sessionId,
      senderId,
      sender: await this.requiredUser(senderId),
      messageType: "text",
      content,
      relatedOrderId: null,
      createdAt: now,
      updatedAt: now
    };
    const items = this.messages.get(sessionId) ?? [];

    items.push(message);
    this.messages.set(sessionId, items);
    this.sessions.set(sessionId, {
      ...session,
      lastMessage: content,
      lastMessageAt: now,
      updatedAt: now
    });

    return message;
  }

  private async requiredUser(userId: string): Promise<ChatUserDto> {
    const user = await this.usersRepository.findById(userId);

    if (!user) {
      throw new Error("user not found");
    }

    return {
      id: user.id,
      phone: user.phone,
      role: user.role,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl
    };
  }

  private requiredCoach(coachId: string) {
    const coach = this.coaches.get(coachId);

    if (!coach) {
      throw new Error("coach not found");
    }

    return coach;
  }
}

describe("Chats API", () => {
  let app: INestApplication;
  const usersRepository = new InMemoryUsersRepository();
  const chatsRepository = new InMemoryChatsRepository(usersRepository);

  beforeAll(async () => {
    process.env.JWT_SECRET = "test-jwt-secret";

    await usersRepository.create({ phone: "18830000001", role: "admin", nickname: "测试管理员" });
    await usersRepository.create({ phone: "18830000002", role: "student", nickname: "测试学员" });
    await usersRepository.create({ phone: "18830000003", role: "coach", nickname: "已上线教练" });
    await usersRepository.create({ phone: "18830000004", role: "coach", nickname: "未审核教练" });
    await usersRepository.create({ phone: "18830000005", role: "student", nickname: "无关学员" });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(USER_REPOSITORY)
      .useValue(usersRepository)
      .overrideProvider(CHATS_REPOSITORY)
      .useValue(chatsRepository)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const login = async (role: AuthUser["role"], phone: string) => {
    const response = await request(app.getHttpServer()).post("/api/auth/login").send({
      phone,
      code: "000000",
      role
    });

    return response.body.accessToken as string;
  };

  it("allows student to create chat with approved online coach and reuses existing session", async () => {
    const studentToken = await login("student", "18830000002");

    const created = await request(app.getHttpServer())
      .post("/api/chats")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        coachId: "coach_approved"
      })
      .expect(201);

    const reused = await request(app.getHttpServer())
      .post("/api/chats")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        coachId: "coach_approved"
      })
      .expect(201);

    expect(reused.body.id).toBe(created.body.id);
  });

  it("rejects student chat creation with unapproved coach and coach-created chats", async () => {
    const studentToken = await login("student", "18830000002");
    const coachToken = await login("coach", "18830000003");

    await request(app.getHttpServer())
      .post("/api/chats")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        coachId: "coach_pending"
      })
      .expect(400);

    await request(app.getHttpServer())
      .post("/api/chats")
      .set("Authorization", `Bearer ${coachToken}`)
      .send({
        coachId: "coach_approved"
      })
      .expect(403);
  });

  it("allows participants to list sessions messages and send text messages", async () => {
    const studentToken = await login("student", "18830000002");
    const coachToken = await login("coach", "18830000003");
    const chat = await request(app.getHttpServer())
      .post("/api/chats")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        coachId: "coach_approved"
      })
      .expect(201);

    const studentChats = await request(app.getHttpServer())
      .get("/api/chats")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);

    const coachChats = await request(app.getHttpServer())
      .get("/api/chats")
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(200);

    expect(studentChats.body.map((session: ChatSessionDto) => session.id)).toContain(chat.body.id);
    expect(coachChats.body.map((session: ChatSessionDto) => session.id)).toContain(chat.body.id);

    await request(app.getHttpServer())
      .post(`/api/chats/${chat.body.id}/messages`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        content: "你好，想咨询周末课程"
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/chats/${chat.body.id}/messages`)
      .set("Authorization", `Bearer ${coachToken}`)
      .send({
        content: "可以，周六下午有时间"
      })
      .expect(201);

    const messages = await request(app.getHttpServer())
      .get(`/api/chats/${chat.body.id}/messages`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);

    expect(messages.body.map((message: ChatMessageDto) => message.content)).toEqual([
      "你好，想咨询周末课程",
      "可以，周六下午有时间"
    ]);
  });

  it("rejects empty messages and unrelated users", async () => {
    const studentToken = await login("student", "18830000002");
    const otherStudentToken = await login("student", "18830000005");
    const chat = await request(app.getHttpServer())
      .post("/api/chats")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        coachId: "coach_approved"
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/chats/${chat.body.id}/messages`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        content: "   "
      })
      .expect(400);

    await request(app.getHttpServer())
      .get(`/api/chats/${chat.body.id}/messages`)
      .set("Authorization", `Bearer ${otherStudentToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/chats/${chat.body.id}/messages`)
      .set("Authorization", `Bearer ${otherStudentToken}`)
      .send({
        content: "这不是我的会话"
      })
      .expect(403);
  });
});
