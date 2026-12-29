import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { USER_REPOSITORY, type AuthUser, type CreateUserInput, type UsersRepository } from "../users/users.repository";
import {
  COACHES_REPOSITORY,
  type AdminLogInput,
  type CoachApplicationDto,
  type CoachApplicationListOptions,
  type CoachPricingCreateData,
  type CoachPricingDto,
  type CoachPricingUpdateData,
  type CoachApplicationUserDto,
  type CoachVenueCreateData,
  type CoachVenueDto,
  type CoachVenueUpdateData,
  type CoachesRepository,
  type CoachReviewUpdateData,
  type PublicCoachDto,
  type PublicCoachListOptions,
  type SubmitCoachApplicationData,
  type UpdateCoachProfileData,
  type VenueSummaryDto
} from "./coaches.repository";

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

class InMemoryCoachesRepository implements CoachesRepository {
  readonly adminLogs: AdminLogInput[] = [];
  private readonly applications = new Map<string, CoachApplicationDto>();
  private readonly venues = new Map<string, VenueSummaryDto>([
    [
      "venue_nanshan",
      {
        id: "venue_nanshan",
        name: "深圳湾体育中心羽毛球馆",
        city: "深圳",
        district: "南山区",
        address: "深圳市南山区滨海大道",
        openingHours: "09:00-22:00",
        priceReference: "80-140 元/小时",
        status: "active"
      }
    ],
    [
      "venue_futian",
      {
        id: "venue_futian",
        name: "福田体育公园羽毛球馆",
        city: "深圳",
        district: "福田区",
        address: "深圳市福田区福强路",
        openingHours: "09:00-22:30",
        priceReference: "90-150 元/小时",
        status: "active"
      }
    ],
    [
      "venue_inactive",
      {
        id: "venue_inactive",
        name: "已下架测试场地",
        city: "深圳",
        district: "罗湖区",
        address: "深圳市罗湖区测试路",
        openingHours: "09:00-21:00",
        priceReference: "60-100 元/小时",
        status: "inactive"
      }
    ]
  ]);
  private readonly coachVenues = new Map<string, CoachVenueDto>();
  private readonly coachPricing = new Map<string, CoachPricingDto>();
  private applicationCount = 0;
  private certificationCount = 0;
  private coachVenueCount = 0;
  private coachPricingCount = 0;

  constructor(private readonly usersRepository: InMemoryUsersRepository) {}

  async findApplicationByUserId(userId: string) {
    return [...this.applications.values()].find((application) => application.userId === userId) ?? null;
  }

  async findApplicationById(id: string) {
    return this.applications.get(id) ?? null;
  }

  async listApplications(options: CoachApplicationListOptions) {
    return [...this.applications.values()].filter((application) => {
      if (options.status && application.verificationStatus !== options.status) {
        return false;
      }

      if (options.keyword) {
        const keyword = options.keyword.toLowerCase();
        const haystack = [
          application.realName ?? "",
          application.displayName,
          application.city,
          application.user.phone
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(keyword);
      }

      return true;
    });
  }

  async submitApplication(userId: string, input: SubmitCoachApplicationData) {
    const existing = await this.findApplicationByUserId(userId);
    const now = new Date();
    const user = await this.requiredUser(userId);
    const id = existing?.id ?? `coach_${++this.applicationCount}`;
    const application: CoachApplicationDto = {
      id,
      userId,
      user,
      realName: input.realName,
      displayName: input.displayName,
      city: input.city,
      bio: input.bio,
      teachingYears: input.teachingYears,
      sportType: "badminton",
      skillTags: input.skillTags,
      level: existing?.level ?? "L1",
      verificationStatus: "pending",
      verificationRemark: null,
      ratingScore: 0,
      ratingCount: 0,
      status: "draft",
      certifications: input.certifications.map((certification) => ({
        id: `cert_${++this.certificationCount}`,
        coachId: id,
        certType: certification.certType,
        title: certification.title,
        description: certification.description,
        fileUrl: certification.fileUrl,
        status: "pending",
        createdAt: now,
        updatedAt: now
      })),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    };

    this.applications.set(id, application);
    return application;
  }

  async updateProfile(userId: string, input: UpdateCoachProfileData) {
    const application = await this.findApplicationByUserId(userId);

    if (!application) {
      throw new Error("coach application not found");
    }

    const updated: CoachApplicationDto = {
      ...application,
      ...input,
      updatedAt: new Date()
    };

    this.applications.set(updated.id, updated);
    return updated;
  }

  async updateReviewStatus(id: string, input: CoachReviewUpdateData) {
    const application = this.applications.get(id);

    if (!application) {
      throw new Error("coach application not found");
    }

    const updated: CoachApplicationDto = {
      ...application,
      ...input,
      level: input.level ?? application.level,
      updatedAt: new Date()
    };

    this.applications.set(id, updated);
    return updated;
  }

  async createAdminLog(input: AdminLogInput) {
    this.adminLogs.push(input);
  }

  async findVenueById(id: string) {
    return this.venues.get(id) ?? null;
  }

  async listCoachVenues(coachId: string) {
    return [...this.coachVenues.values()].filter((coachVenue) => coachVenue.coachId === coachId);
  }

  async findCoachVenueById(id: string) {
    return this.coachVenues.get(id) ?? null;
  }

  async createCoachVenue(coachId: string, input: CoachVenueCreateData) {
    const existing = [...this.coachVenues.values()].find(
      (coachVenue) => coachVenue.coachId === coachId && coachVenue.venueId === input.venueId
    );
    const now = new Date();
    const id = existing?.id ?? `coach_venue_${++this.coachVenueCount}`;
    const venue = this.requiredVenue(input.venueId);
    const coachVenue: CoachVenueDto = {
      id,
      coachId,
      venueId: input.venueId,
      venue,
      customPrice: null,
      includeVenueFee: input.includeVenueFee,
      venueFeeDescription: input.venueFeeDescription,
      isRecommended: input.isRecommended,
      status: input.status,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    };

    this.coachVenues.set(id, coachVenue);
    return coachVenue;
  }

  async updateCoachVenue(coachId: string, id: string, input: CoachVenueUpdateData) {
    const coachVenue = this.coachVenues.get(id);

    if (!coachVenue || coachVenue.coachId !== coachId) {
      return null;
    }

    const updated: CoachVenueDto = {
      ...coachVenue,
      ...input,
      updatedAt: new Date()
    };

    this.coachVenues.set(id, updated);
    return updated;
  }

  async deactivateCoachVenue(coachId: string, id: string) {
    return this.updateCoachVenue(coachId, id, {
      status: "inactive"
    });
  }

  async listCoachPricing(coachId: string) {
    return [...this.coachPricing.values()].filter((pricing) => pricing.coachId === coachId);
  }

  async findCoachPricingById(id: string) {
    return this.coachPricing.get(id) ?? null;
  }

  async createCoachPricing(coachId: string, input: CoachPricingCreateData) {
    const now = new Date();
    const pricing: CoachPricingDto = {
      id: `coach_pricing_${++this.coachPricingCount}`,
      coachId,
      courseType: input.courseType,
      durationMinutes: input.durationMinutes,
      price: input.price,
      includeVenueFee: input.includeVenueFee,
      description: input.description,
      status: input.status,
      createdAt: now,
      updatedAt: now
    };

    this.coachPricing.set(pricing.id, pricing);
    return pricing;
  }

  async updateCoachPricing(coachId: string, id: string, input: CoachPricingUpdateData) {
    const pricing = this.coachPricing.get(id);

    if (!pricing || pricing.coachId !== coachId) {
      return null;
    }

    const updated: CoachPricingDto = {
      ...pricing,
      ...input,
      updatedAt: new Date()
    };

    this.coachPricing.set(id, updated);
    return updated;
  }

  async deactivateCoachPricing(coachId: string, id: string) {
    return this.updateCoachPricing(coachId, id, {
      status: "inactive"
    });
  }

  async refreshCoachPublishStatus(coachId: string) {
    const application = this.applications.get(coachId);

    if (!application || application.verificationStatus !== "approved" || application.status === "suspended") {
      return;
    }

    const hasActiveVenue = [...this.coachVenues.values()].some(
      (coachVenue) =>
        coachVenue.coachId === coachId && coachVenue.status === "active" && coachVenue.venue.status === "active"
    );
    const hasActivePricing = [...this.coachPricing.values()].some(
      (pricing) => pricing.coachId === coachId && pricing.status === "active"
    );

    this.applications.set(coachId, {
      ...application,
      status: hasActiveVenue && hasActivePricing ? "online" : "offline",
      updatedAt: new Date()
    });
  }

  async listPublicCoaches(options: PublicCoachListOptions) {
    return [...this.applications.values()]
      .map((application) => this.toPublicCoach(application, options))
      .filter((coach) => coach !== null);
  }

  async findPublicCoachById(id: string) {
    const application = this.applications.get(id);
    return application ? this.toPublicCoach(application, {}) : null;
  }

  async listPublicCoachesByVenueId(venueId: string) {
    return [...this.applications.values()]
      .map((application) => this.toPublicCoach(application, { venueId }))
      .filter((coach) => coach !== null);
  }

  private async requiredUser(userId: string): Promise<CoachApplicationUserDto> {
    const user = await this.usersRepository.findById(userId);

    if (!user) {
      throw new Error("user not found");
    }

    return user;
  }

  private requiredVenue(venueId: string) {
    const venue = this.venues.get(venueId);

    if (!venue) {
      throw new Error("venue not found");
    }

    return venue;
  }

  private toPublicCoach(
    application: CoachApplicationDto,
    options: PublicCoachListOptions & { venueId?: string }
  ): PublicCoachDto | null {
    const activeVenues = [...this.coachVenues.values()].filter(
      (coachVenue) =>
        coachVenue.coachId === application.id &&
        coachVenue.status === "active" &&
        coachVenue.venue.status === "active" &&
        (!options.venueId || coachVenue.venueId === options.venueId) &&
        (!options.city || coachVenue.venue.city === options.city) &&
        (!options.district || coachVenue.venue.district === options.district)
    );
    const activePricing = [...this.coachPricing.values()].filter(
      (pricing) => pricing.coachId === application.id && pricing.status === "active"
    );

    if (
      application.verificationStatus !== "approved" ||
      application.status !== "online" ||
      !activeVenues.length ||
      !activePricing.length
    ) {
      return null;
    }

    if (options.keyword) {
      const keyword = options.keyword.toLowerCase();
      const haystack = [application.displayName, application.bio ?? "", application.city, application.user.phone]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(keyword)) {
        return null;
      }
    }

    return {
      ...application,
      venues: activeVenues,
      pricing: activePricing
    };
  }
}

describe("Coach applications API", () => {
  let app: INestApplication;
  const usersRepository = new InMemoryUsersRepository();
  const coachesRepository = new InMemoryCoachesRepository(usersRepository);

  beforeAll(async () => {
    process.env.JWT_SECRET = "test-jwt-secret";

    await usersRepository.create({ phone: "18820000001", role: "admin", nickname: "测试管理员" });
    await usersRepository.create({ phone: "18820000002", role: "student", nickname: "测试学员" });
    await usersRepository.create({ phone: "18820000003", role: "coach", nickname: "测试教练一" });
    await usersRepository.create({ phone: "18820000004", role: "coach", nickname: "测试教练二" });
    await usersRepository.create({ phone: "18820000005", role: "coach", nickname: "测试教练三" });
    await usersRepository.create({ phone: "18820000006", role: "coach", nickname: "测试教练四" });
    await usersRepository.create({ phone: "18820000007", role: "coach", nickname: "测试教练五" });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(USER_REPOSITORY)
      .useValue(usersRepository)
      .overrideProvider(COACHES_REPOSITORY)
      .useValue(coachesRepository)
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

  const submitApplication = async (phone: string, displayName: string) => {
    const token = await login("coach", phone);
    const response = await request(app.getHttpServer())
      .post("/api/coach/applications")
      .set("Authorization", `Bearer ${token}`)
      .send({
        realName: displayName,
        displayName,
        city: "深圳",
        teachingYears: 5,
        bio: "专注青少年羽毛球基础训练",
        certificateDescription: "中国羽协初级教练员证书",
        awardDescription: "深圳市业余羽毛球公开赛前三",
        experienceDescription: "五年青少年教学经验"
      })
      .expect(201);

    return {
      token,
      application: response.body as CoachApplicationDto
    };
  };

  const approveApplication = async (applicationId: string, level: string) => {
    const adminToken = await login("admin", "18820000001");
    await request(app.getHttpServer())
      .post(`/api/admin/coaches/applications/${applicationId}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        level
      })
      .expect(201);
  };

  const prepareApprovedCoach = async (phone: string, displayName: string, level = "L2") => {
    const { token, application } = await submitApplication(phone, displayName);
    await approveApplication(application.id, level);

    return {
      token,
      application
    };
  };

  it("allows coach to submit and read own application", async () => {
    const { token, application } = await submitApplication("18820000003", "王教练");

    expect(application.verificationStatus).toBe("pending");
    expect(application.status).toBe("draft");
    expect(application.certifications).toHaveLength(3);

    const statusResponse = await request(app.getHttpServer())
      .get("/api/coach/application")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(statusResponse.body.id).toBe(application.id);
  });

  it("allows coach to update base profile after applying", async () => {
    const token = await login("coach", "18820000003");

    const response = await request(app.getHttpServer())
      .put("/api/coach/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({
        displayName: "王教练 Pro",
        teachingYears: 6,
        bio: "更新后的教练简介"
      })
      .expect(200);

    expect(response.body.displayName).toBe("王教练 Pro");
    expect(response.body.teachingYears).toBe(6);
  });

  it("rejects student coach application submission", async () => {
    const studentToken = await login("student", "18820000002");

    await request(app.getHttpServer())
      .post("/api/coach/applications")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        realName: "无权限用户",
        displayName: "无权限用户",
        teachingYears: 1,
        certificateDescription: "不应提交成功"
      })
      .expect(403);
  });

  it("allows admin to list detail and approve application with level", async () => {
    const adminToken = await login("admin", "18820000001");
    const { application } = await submitApplication("18820000004", "李教练");

    const listResponse = await request(app.getHttpServer())
      .get("/api/admin/coaches/applications")
      .query({ status: "pending", keyword: "李教练" })
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(listResponse.body.total).toBe(1);

    await request(app.getHttpServer())
      .get(`/api/admin/coaches/applications/${application.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    const approved = await request(app.getHttpServer())
      .post(`/api/admin/coaches/applications/${application.id}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        level: "L3",
        remark: "资料完整，先定 L3"
      })
      .expect(201);

    expect(approved.body.verificationStatus).toBe("approved");
    expect(approved.body.level).toBe("L3");
    expect(approved.body.status).toBe("offline");
    expect(coachesRepository.adminLogs.at(-1)?.actionType).toBe("coach_application_approved");
  });

  it("allows admin to reject and request more info with AdminLog", async () => {
    const adminToken = await login("admin", "18820000001");
    const { application } = await submitApplication("18820000005", "陈教练");

    const rejected = await request(app.getHttpServer())
      .post(`/api/admin/coaches/applications/${application.id}/reject`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        reason: "证书信息不清晰"
      })
      .expect(201);

    expect(rejected.body.verificationStatus).toBe("rejected");
    expect(rejected.body.verificationRemark).toBe("证书信息不清晰");
    expect(coachesRepository.adminLogs.at(-1)?.actionType).toBe("coach_application_rejected");

    const moreInfo = await request(app.getHttpServer())
      .post(`/api/admin/coaches/applications/${application.id}/request-more-info`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        reason: "请补充教学经历证明"
      })
      .expect(201);

    expect(moreInfo.body.verificationStatus).toBe("need_more_info");
    expect(moreInfo.body.verificationRemark).toBe("请补充教学经历证明");
    expect(coachesRepository.adminLogs.at(-1)?.actionType).toBe("coach_application_more_info_requested");
  });

  it("rejects non admin review actions", async () => {
    const coachToken = await login("coach", "18820000003");
    const application = await coachesRepository.findApplicationByUserId("user_3");

    await request(app.getHttpServer())
      .post(`/api/admin/coaches/applications/${application?.id ?? "missing"}/approve`)
      .set("Authorization", `Bearer ${coachToken}`)
      .send({
        level: "L2"
      })
      .expect(403);
  });

  it("allows approved coach to manage venues and pricing", async () => {
    const { token } = await prepareApprovedCoach("18820000006", "赵教练", "L4");

    const firstVenue = await request(app.getHttpServer())
      .post("/api/coach/venues")
      .set("Authorization", `Bearer ${token}`)
      .send({
        venueId: "venue_nanshan",
        isRecommended: true,
        includeVenueFee: true,
        venueFeeDescription: "价格已包含基础场地费"
      })
      .expect(201);

    await request(app.getHttpServer())
      .post("/api/coach/venues")
      .set("Authorization", `Bearer ${token}`)
      .send({
        venueId: "venue_futian",
        isRecommended: false,
        includeVenueFee: false,
        venueFeeDescription: "场地费现场自理"
      })
      .expect(201);

    await request(app.getHttpServer())
      .put(`/api/coach/venues/${firstVenue.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        includeVenueFee: false,
        venueFeeDescription: "更新为不含场地费"
      })
      .expect(200);

    const pricing = await request(app.getHttpServer())
      .post("/api/coach/pricing")
      .set("Authorization", `Bearer ${token}`)
      .send({
        courseType: "private_1v1",
        durationMinutes: 60,
        price: 30000,
        includeVenueFee: false,
        description: "1v1 基础训练"
      })
      .expect(201);

    expect(pricing.body.price).toBe(30000);

    await request(app.getHttpServer())
      .put(`/api/coach/pricing/${pricing.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        price: 32000
      })
      .expect(200);

    const ownVenues = await request(app.getHttpServer())
      .get("/api/coach/venues")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(ownVenues.body).toHaveLength(2);
  });

  it("rejects venue binding before approval and protects ownership", async () => {
    const pendingToken = await login("coach", "18820000003");

    await request(app.getHttpServer())
      .post("/api/coach/venues")
      .set("Authorization", `Bearer ${pendingToken}`)
      .send({
        venueId: "venue_nanshan"
      })
      .expect(400);

    const { token: otherCoachToken } = await prepareApprovedCoach("18820000007", "周教练", "L2");
    const publicCoaches = await request(app.getHttpServer()).get("/api/coaches").expect(200);
    const zhao = publicCoaches.body.items.find((coach: PublicCoachDto) => coach.displayName === "赵教练");
    const zhaoVenueId = zhao.venues[0].id as string;

    await request(app.getHttpServer())
      .put(`/api/coach/venues/${zhaoVenueId}`)
      .set("Authorization", `Bearer ${otherCoachToken}`)
      .send({
        isRecommended: true
      })
      .expect(404);
  });

  it("lists public coaches and hides unapproved coaches", async () => {
    const response = await request(app.getHttpServer()).get("/api/coaches").expect(200);

    expect(response.body.items.map((coach: PublicCoachDto) => coach.displayName)).toContain("赵教练");
    expect(response.body.items.map((coach: PublicCoachDto) => coach.displayName)).not.toContain("王教练 Pro");

    const venueCoaches = await request(app.getHttpServer()).get("/api/venues/venue_nanshan/coaches").expect(200);
    expect(venueCoaches.body.items.map((coach: PublicCoachDto) => coach.displayName)).toContain("赵教练");

    const zhao = response.body.items.find((coach: PublicCoachDto) => coach.displayName === "赵教练") as PublicCoachDto;
    const detail = await request(app.getHttpServer()).get(`/api/coaches/${zhao.id}`).expect(200);

    expect(detail.body.verificationStatus).toBe("approved");
    expect(detail.body.venues).toHaveLength(2);
    expect(detail.body.pricing[0].price).toBe(32000);
  });

  it("deactivates venues and pricing instead of physical deletion", async () => {
    const zhao = await coachesRepository.findApplicationByUserId("user_6");
    const token = await login("coach", "18820000006");
    const venues = await coachesRepository.listCoachVenues(zhao?.id ?? "missing");
    const pricing = await coachesRepository.listCoachPricing(zhao?.id ?? "missing");
    const firstVenue = venues[0];
    const firstPricing = pricing[0];

    expect(firstVenue).toBeDefined();
    expect(firstPricing).toBeDefined();

    await request(app.getHttpServer())
      .delete(`/api/coach/venues/${firstVenue?.id}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/coach/pricing/${firstPricing?.id}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    const updatedVenues = await coachesRepository.listCoachVenues(zhao?.id ?? "missing");
    const updatedPricing = await coachesRepository.listCoachPricing(zhao?.id ?? "missing");

    expect(updatedVenues.find((venue) => venue.id === firstVenue?.id)?.status).toBe("inactive");
    expect(updatedPricing.find((item) => item.id === firstPricing?.id)?.status).toBe("inactive");
  });
});
