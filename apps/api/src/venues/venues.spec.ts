import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { USER_REPOSITORY, type AuthUser, type CreateUserInput, type UsersRepository } from "../users/users.repository";
import {
  VENUES_REPOSITORY,
  type RequiredVenueCreateInput,
  type VenueDto,
  type VenueListOptions,
  type VenuesRepository,
  type VenueUpdateData
} from "./venues.repository";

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

class InMemoryVenuesRepository implements VenuesRepository {
  private readonly venues = new Map<string, VenueDto>();

  constructor(initialVenues: VenueDto[]) {
    for (const venue of initialVenues) {
      this.venues.set(venue.id, venue);
    }
  }

  async list(options: VenueListOptions) {
    return [...this.venues.values()].filter((venue) => {
      if (options.activeOnly && venue.status !== "active") {
        return false;
      }

      if (options.city && venue.city !== options.city) {
        return false;
      }

      if (options.district && venue.district !== options.district) {
        return false;
      }

      if (options.keyword) {
        const keyword = options.keyword.toLowerCase();
        const haystack = [venue.name, venue.address, venue.district ?? ""].join(" ").toLowerCase();
        return haystack.includes(keyword);
      }

      return true;
    });
  }

  async findById(id: string) {
    return this.venues.get(id) ?? null;
  }

  async create(input: RequiredVenueCreateInput) {
    const now = new Date();
    const venue: VenueDto = {
      id: `venue_${this.venues.size + 1}`,
      ...input,
      createdAt: now,
      updatedAt: now
    };

    this.venues.set(venue.id, venue);
    return venue;
  }

  async update(id: string, input: VenueUpdateData) {
    const venue = this.venues.get(id);

    if (!venue) {
      throw new Error("venue not found");
    }

    const updated = {
      ...venue,
      ...input,
      updatedAt: new Date()
    };

    this.venues.set(id, updated);
    return updated;
  }
}

const createVenue = (input: Partial<VenueDto> & Pick<VenueDto, "id" | "name" | "district" | "address">): VenueDto => {
  const now = new Date();
  return {
    city: "深圳",
    latitude: null,
    longitude: null,
    phone: null,
    openingHours: "09:00-22:00",
    priceReference: "80-120 元/小时",
    description: null,
    images: [],
    status: "active",
    createdAt: now,
    updatedAt: now,
    ...input
  };
};

describe("Venues API", () => {
  let app: INestApplication;
  const usersRepository = new InMemoryUsersRepository();

  beforeAll(async () => {
    process.env.JWT_SECRET = "test-jwt-secret";

    await usersRepository.create({
      phone: "18810000001",
      role: "admin",
      nickname: "测试管理员"
    });

    const venuesRepository = new InMemoryVenuesRepository([
      createVenue({
        id: "venue_nanshan",
        name: "深圳湾体育中心羽毛球馆",
        district: "南山区",
        address: "深圳市南山区滨海大道",
        latitude: 22.517,
        longitude: 113.941
      }),
      createVenue({
        id: "venue_futian",
        name: "福田体育公园羽毛球馆",
        district: "福田区",
        address: "深圳市福田区福强路",
        latitude: 22.525,
        longitude: 114.055
      }),
      createVenue({
        id: "venue_inactive",
        name: "已下架测试场地",
        district: "罗湖区",
        address: "深圳市罗湖区测试路",
        status: "inactive"
      })
    ]);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(USER_REPOSITORY)
      .useValue(usersRepository)
      .overrideProvider(VENUES_REPOSITORY)
      .useValue(venuesRepository)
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

  it("lists only active venues for public users", async () => {
    const response = await request(app.getHttpServer()).get("/api/venues").expect(200);

    expect(response.body.total).toBe(2);
    expect(response.body.items.map((venue: VenueDto) => venue.name)).not.toContain("已下架测试场地");
  });

  it("supports city district and keyword filters", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/venues")
      .query({
        city: "深圳",
        district: "南山区",
        keyword: "深圳湾"
      })
      .expect(200);

    expect(response.body.total).toBe(1);
    expect(response.body.items[0].id).toBe("venue_nanshan");
  });

  it("sorts by distance when latitude and longitude are provided", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/venues")
      .query({
        latitude: "22.516",
        longitude: "113.94"
      })
      .expect(200);

    expect(response.body.items[0].id).toBe("venue_nanshan");
    expect(response.body.items[0].distanceMeters).toEqual(expect.any(Number));
  });

  it("returns public venue detail only when active", async () => {
    await request(app.getHttpServer()).get("/api/venues/venue_nanshan").expect(200);
    await request(app.getHttpServer()).get("/api/venues/venue_inactive").expect(404);
  });

  it("allows admin to create update and inactivate venues", async () => {
    const adminToken = await login("admin", "18810000001");

    const created = await request(app.getHttpServer())
      .post("/api/admin/venues")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "宝安体育馆羽毛球场",
        city: "深圳",
        district: "宝安区",
        address: "深圳市宝安区新湖路",
        latitude: 22.56,
        longitude: 113.89,
        priceReference: "90-130 元/小时",
        openingHours: "09:00-22:30"
      })
      .expect(201);

    await request(app.getHttpServer())
      .put(`/api/admin/venues/${created.body.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        priceReference: "100-150 元/小时"
      })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/admin/venues/${created.body.id}/inactivate`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(201);

    await request(app.getHttpServer()).get(`/api/venues/${created.body.id}`).expect(404);
  });

  it("rejects non admin venue mutation", async () => {
    const studentToken = await login("student", "18810000002");

    await request(app.getHttpServer())
      .post("/api/admin/venues")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        name: "无权限新增场地",
        address: "深圳市测试地址"
      })
      .expect(403);
  });
});

