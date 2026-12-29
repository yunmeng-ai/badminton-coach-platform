import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { USER_REPOSITORY, type AuthUser, type CreateUserInput, type UsersRepository } from "../users/users.repository";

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

describe("Auth API", () => {
  let app: INestApplication;
  const usersRepository = new InMemoryUsersRepository();

  beforeAll(async () => {
    process.env.JWT_SECRET = "test-jwt-secret";
    process.env.SKIP_PRISMA_CONNECT = "true";

    await usersRepository.create({
      phone: "18800000001",
      role: "admin",
      nickname: "测试管理员"
    });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(USER_REPOSITORY)
      .useValue(usersRepository)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("logs in with mock code and returns access token plus user", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({
        phone: "18800009999",
        code: "000000",
        role: "student"
      })
      .expect(201);

    expect(response.body.accessToken).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      phone: "18800009999",
      role: "student",
      status: "active"
    });
  });

  it("returns current user from access token", async () => {
    const login = await request(app.getHttpServer()).post("/api/auth/login").send({
      phone: "18800008888",
      code: "000000",
      role: "coach"
    });

    const response = await request(app.getHttpServer())
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${login.body.accessToken}`)
      .expect(200);

    expect(response.body.user).toMatchObject({
      phone: "18800008888",
      role: "coach"
    });
  });

  it("rejects protected route without token", async () => {
    await request(app.getHttpServer()).get("/api/protected").expect(401);
  });

  it("rejects role mismatch with 403", async () => {
    const login = await request(app.getHttpServer()).post("/api/auth/login").send({
      phone: "18800007777",
      code: "000000",
      role: "student"
    });

    await request(app.getHttpServer())
      .get("/api/admin/protected")
      .set("Authorization", `Bearer ${login.body.accessToken}`)
      .expect(403);
  });

  it("allows matching admin role", async () => {
    const login = await request(app.getHttpServer()).post("/api/auth/login").send({
      phone: "18800000001",
      code: "000000",
      role: "admin"
    });

    await request(app.getHttpServer())
      .get("/api/admin/protected")
      .set("Authorization", `Bearer ${login.body.accessToken}`)
      .expect(200);
  });
});
