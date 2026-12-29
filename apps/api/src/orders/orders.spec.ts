import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { USER_REPOSITORY, type AuthUser, type CreateUserInput, type UsersRepository } from "../users/users.repository";
import {
  ORDERS_REPOSITORY,
  type AdminDashboardSummaryDto,
  type AdminOrderDetailDto,
  type AdminOrderRefundDto,
  type AdminOrderListQuery,
  type AdminOrderListResult,
  type AdminOrderReviewDto,
  type CompleteRefundData,
  type CreateOrderData,
  type CreateRefundData,
  type CreateReviewData,
  type MockPayResult,
  type OrderAvailableCoachDto,
  type OrderDto,
  type OrderPricingDto,
  type OrdersRepository,
  type PaymentDto,
  type RefundDto,
  type RejectRefundData,
  type ReviewDto
} from "./orders.repository";
import type { OrderPaymentStatus, OrderStatus, RefundStatus } from "@mengbi/database";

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

  all() {
    return [...this.users.values()];
  }
}

class InMemoryOrdersRepository implements OrdersRepository {
  private readonly orders = new Map<string, OrderDto>();
  private readonly payments = new Map<string, PaymentDto>();
  private readonly refunds = new Map<string, RefundDto>();
  private readonly reviews = new Map<string, ReviewDto>();
  private readonly coachRatings = new Map<string, { ratingScore: number; ratingCount: number }>();
  private readonly pricing = new Map<string, OrderPricingDto>([
    [
      "pricing_coach_1",
      {
        id: "pricing_coach_1",
        coachId: "coach_1",
        courseType: "private_1v1",
        durationMinutes: 60,
        price: 30000,
        includeVenueFee: false,
        description: "1v1 基础训练",
        status: "active"
      }
    ],
    [
      "pricing_coach_2",
      {
        id: "pricing_coach_2",
        coachId: "coach_2",
        courseType: "private_1v1",
        durationMinutes: 60,
        price: 28000,
        includeVenueFee: false,
        description: "其他教练价格",
        status: "active"
      }
    ],
    [
      "pricing_inactive",
      {
        id: "pricing_inactive",
        coachId: "coach_1",
        courseType: "private_1v1",
        durationMinutes: 90,
        price: 45000,
        includeVenueFee: false,
        description: "已下架价格",
        status: "inactive"
      }
    ]
  ]);
  private orderCount = 0;
  private paymentCount = 0;
  private refundCount = 0;
  private reviewCount = 0;
  private adminLogCount = 0;

  constructor(private readonly usersRepository: InMemoryUsersRepository) {}

  async findAvailableCoachById(coachId: string) {
    const coaches: Record<string, OrderAvailableCoachDto> = {
      coach_1: {
        id: "coach_1",
        userId: "user_3",
        realName: "王真实",
        displayName: "已上线教练",
        level: "L3",
        verificationStatus: "approved",
        status: "online",
        user: await this.requiredUser("user_3"),
        venues: [
          {
            venueId: "venue_1",
            status: "active",
            venue: {
              id: "venue_1",
              name: "深圳湾体育中心羽毛球馆",
              city: "深圳",
              district: "南山区",
              address: "深圳市南山区滨海大道",
              status: "active"
            }
          }
        ],
        pricing: [this.pricing.get("pricing_coach_1") as OrderPricingDto]
      }
    };

    return coaches[coachId] ?? null;
  }

  async findPricingById(pricingId: string) {
    return this.pricing.get(pricingId) ?? null;
  }

  async createOrder(input: CreateOrderData) {
    const now = new Date();
    const order: OrderDto = {
      id: `order_${++this.orderCount}`,
      orderNo: input.orderNo,
      studentId: input.studentId,
      student: await this.requiredUser(input.studentId),
      coachId: input.coachId,
      coach: {
        id: "coach_1",
        userId: "user_3",
        realName: "王真实",
        displayName: "已上线教练",
        level: "L3",
        verificationStatus: "approved",
        status: "online",
        user: await this.requiredUser("user_3")
      },
      venueId: input.venueId,
      venue: {
        id: "venue_1",
        name: "深圳湾体育中心羽毛球馆",
        city: "深圳",
        district: "南山区",
        address: "深圳市南山区滨海大道",
        status: "active"
      },
      sportType: "badminton",
      courseDate: input.courseDate,
      startTime: input.startTime,
      endTime: input.endTime,
      durationMinutes: input.durationMinutes,
      coachFee: input.coachFee,
      venueFee: input.venueFee,
      includeVenueFee: input.includeVenueFee,
      platformFee: input.platformFee,
      totalAmount: input.totalAmount,
      coachIncome: input.coachIncome,
      note: input.note,
      status: "pending_coach_confirm",
      paymentStatus: "unpaid",
      createdAt: now,
      updatedAt: now
    };

    this.orders.set(order.id, order);
    return order;
  }

  async listStudentOrders(studentId: string) {
    return [...this.orders.values()].filter((order) => order.studentId === studentId);
  }

  async listCoachOrders(coachUserId: string) {
    return [...this.orders.values()].filter((order) => order.coach.userId === coachUserId);
  }

  async findOrderById(id: string) {
    return this.orders.get(id) ?? null;
  }

  async listAdminOrders(query: AdminOrderListQuery): Promise<AdminOrderListResult> {
    const filtered = [...this.orders.values()]
      .filter((order) => !query.status || order.status === query.status)
      .filter((order) => !query.paymentStatus || order.paymentStatus === query.paymentStatus)
      .filter((order) => !query.dateFrom || order.createdAt.getTime() >= query.dateFrom.getTime())
      .filter((order) => !query.dateTo || order.createdAt.getTime() <= query.dateTo.getTime())
      .filter((order) => this.matchesAdminOrderKeyword(order, query.keyword))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const start = (query.page - 1) * query.pageSize;
    const items = filtered.slice(start, start + query.pageSize);

    return {
      items,
      total: filtered.length,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(filtered.length / query.pageSize)
    };
  }

  async findAdminOrderById(id: string): Promise<AdminOrderDetailDto | null> {
    const order = this.orders.get(id);

    if (!order) {
      return null;
    }

    return {
      ...order,
      payments: [...this.payments.values()].filter((payment) => payment.orderId === id),
      refunds: [...this.refunds.values()].filter((refund) => refund.orderId === id).map((refund) => this.refundWithoutOrder(refund)),
      reviews: [...this.reviews.values()].filter((review) => review.orderId === id).map((review) => this.reviewWithoutOrder(review))
    };
  }

  async getAdminDashboardSummary(): Promise<AdminDashboardSummaryDto> {
    const users = this.usersRepository.all();
    const orders = [...this.orders.values()];
    const payments = [...this.payments.values()];
    const paidPaymentStatuses: OrderPaymentStatus[] = ["mock_paid", "partial_refunded", "refunded"];
    const ratingItems = [...this.coachRatings.values()].filter((rating) => rating.ratingCount > 0);
    const averageRatingScore = ratingItems.length
      ? ratingItems.reduce((sum, rating) => sum + rating.ratingScore, 0) / ratingItems.length
      : 0;

    return {
      registeredStudentCount: users.filter((user) => user.role === "student").length,
      registeredCoachCount: users.filter((user) => user.role === "coach").length,
      approvedCoachCount: 1,
      pendingCoachCount: 0,
      activeVenueCount: 1,
      totalOrderCount: orders.length,
      pendingCoachConfirmOrderCount: orders.filter((order) => order.status === "pending_coach_confirm").length,
      pendingPaymentOrderCount: orders.filter((order) => order.status === "pending_payment").length,
      scheduledOrderCount: orders.filter((order) => order.status === "scheduled").length,
      completedOrderCount: orders.filter((order) => order.status === "completed").length,
      refundingOrderCount: orders.filter((order) => order.status === "refunding").length,
      refundedOrderCount: orders.filter((order) => order.status === "refunded").length,
      gmv: orders
        .filter((order) => paidPaymentStatuses.includes(order.paymentStatus))
        .reduce((sum, order) => sum + order.totalAmount, 0),
      mockPaidAmount: payments
        .filter((payment) => payment.paymentChannel === "mock" && ["success", "refunded"].includes(payment.status))
        .reduce((sum, payment) => sum + payment.amount, 0),
      averageCoachRating: Math.round((averageRatingScore / 100) * 100) / 100
    };
  }

  async updateOrderStatus(id: string, status: OrderStatus) {
    return this.updateOrder(id, { status });
  }

  async updateOrderPaymentStatus(id: string, status: OrderStatus, paymentStatus: OrderPaymentStatus) {
    return this.updateOrder(id, { status, paymentStatus });
  }

  async updateOrder(id: string, patch: Partial<Pick<OrderDto, "status" | "paymentStatus">>) {
    const order = this.orders.get(id);

    if (!order) {
      throw new Error("order not found");
    }

    const updated = {
      ...order,
      ...patch,
      updatedAt: new Date()
    };

    this.orders.set(id, updated);
    return updated;
  }

  async findSuccessfulPaymentByOrderId(orderId: string) {
    return [...this.payments.values()].find((payment) => payment.orderId === orderId && payment.status === "success") ?? null;
  }

  async mockPayOrder(orderId: string, paymentNo: string): Promise<MockPayResult> {
    const order = this.orders.get(orderId);

    if (!order) {
      throw new Error("order not found");
    }

    const existingPayment = await this.findSuccessfulPaymentByOrderId(orderId);

    if (existingPayment) {
      return {
        order,
        payment: existingPayment,
        idempotent: true
      };
    }

    const now = new Date();
    const payment: PaymentDto = {
      id: `payment_${++this.paymentCount}`,
      orderId,
      paymentNo,
      paymentChannel: "mock",
      amount: order.totalAmount,
      status: "success",
      paidAt: now,
      createdAt: now,
      updatedAt: now
    };
    const updatedOrder: OrderDto = {
      ...order,
      status: "scheduled",
      paymentStatus: "mock_paid",
      updatedAt: now
    };

    this.payments.set(payment.id, payment);
    this.orders.set(orderId, updatedOrder);

    return {
      order: updatedOrder,
      payment,
      idempotent: false
    };
  }

  successfulPaymentCount(orderId: string) {
    return [...this.payments.values()].filter((payment) => payment.orderId === orderId && payment.status === "success").length;
  }

  async findPendingRefundByOrderId(orderId: string) {
    return [...this.refunds.values()].find((refund) => refund.orderId === orderId && refund.status === "pending") ?? null;
  }

  async createRefund(input: CreateRefundData) {
    const now = new Date();
    const order = await this.updateOrder(input.orderId, { status: "refunding" });
    const refund: RefundDto = {
      id: `refund_${++this.refundCount}`,
      orderId: input.orderId,
      order,
      applicantId: input.applicantId,
      applicant: await this.requiredUser(input.applicantId),
      reason: input.reason,
      description: input.description,
      evidenceUrls: [],
      requestedAmount: input.requestedAmount,
      approvedAmount: null,
      status: "pending",
      adminId: null,
      admin: null,
      adminRemark: null,
      createdAt: now,
      updatedAt: now
    };

    this.refunds.set(refund.id, refund);
    return refund;
  }

  async listRefunds(status?: RefundStatus) {
    return [...this.refunds.values()].filter((refund) => !status || refund.status === status);
  }

  async findRefundById(id: string) {
    return this.refunds.get(id) ?? null;
  }

  async completeRefund(input: CompleteRefundData) {
    const refund = this.requiredRefund(input.refundId);
    const order = await this.updateOrderPaymentStatus(refund.orderId, input.orderStatus, input.paymentStatus);
    const updated: RefundDto = {
      ...refund,
      order,
      approvedAmount: input.approvedAmount,
      status: "completed",
      adminId: input.adminId,
      admin: await this.requiredUser(input.adminId),
      adminRemark: input.adminRemark,
      updatedAt: new Date()
    };

    this.refunds.set(updated.id, updated);
    this.adminLogCount += 1;
    return updated;
  }

  async rejectRefund(input: RejectRefundData) {
    const refund = this.requiredRefund(input.refundId);
    const order = await this.updateOrder(refund.orderId, { status: "scheduled" });
    const updated: RefundDto = {
      ...refund,
      order,
      status: "rejected",
      adminId: input.adminId,
      admin: await this.requiredUser(input.adminId),
      adminRemark: input.adminRemark,
      updatedAt: new Date()
    };

    this.refunds.set(updated.id, updated);
    this.adminLogCount += 1;
    return updated;
  }

  adminLogEntries() {
    return this.adminLogCount;
  }

  async findReviewByOrderId(orderId: string) {
    return [...this.reviews.values()].find((review) => review.orderId === orderId) ?? null;
  }

  async createReview(input: CreateReviewData) {
    const now = new Date();
    const order = this.orders.get(input.orderId);

    if (!order) {
      throw new Error("order not found");
    }

    const review: ReviewDto = {
      id: `review_${++this.reviewCount}`,
      orderId: input.orderId,
      order,
      studentId: input.studentId,
      student: await this.requiredUser(input.studentId),
      coachId: input.coachId,
      rating: input.rating,
      professionalismScore: input.professionalismScore,
      communicationScore: input.communicationScore,
      punctualityScore: input.punctualityScore,
      content: input.content,
      images: [],
      createdAt: now,
      updatedAt: now
    };

    this.reviews.set(review.id, review);
    this.refreshCoachRating(input.coachId);
    return review;
  }

  async listCoachReviews(coachId: string) {
    return [...this.reviews.values()].filter((review) => review.coachId === coachId);
  }

  coachRating(coachId: string) {
    return this.coachRatings.get(coachId) ?? { ratingScore: 0, ratingCount: 0 };
  }

  private matchesAdminOrderKeyword(order: OrderDto, keyword: string | undefined) {
    if (!keyword) {
      return true;
    }

    const normalized = keyword.toLowerCase();
    const values = [
      order.orderNo,
      order.student.phone,
      order.student.nickname,
      order.coach.realName,
      order.coach.displayName,
      order.venue.name
    ];

    return values.some((value) => value?.toLowerCase().includes(normalized));
  }

  private refundWithoutOrder(refund: RefundDto): AdminOrderRefundDto {
    const copy: Partial<RefundDto> = { ...refund };
    delete copy.order;
    return copy as AdminOrderRefundDto;
  }

  private reviewWithoutOrder(review: ReviewDto): AdminOrderReviewDto {
    const copy: Partial<ReviewDto> = { ...review };
    delete copy.order;
    return copy as AdminOrderReviewDto;
  }

  private refreshCoachRating(coachId: string) {
    const reviews = [...this.reviews.values()].filter((review) => review.coachId === coachId);
    const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;

    this.coachRatings.set(coachId, {
      ratingScore: Math.round(average * 100),
      ratingCount: reviews.length
    });
  }

  private requiredRefund(id: string) {
    const refund = this.refunds.get(id);

    if (!refund) {
      throw new Error("refund not found");
    }

    return refund;
  }

  private async requiredUser(userId: string) {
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
}

describe("Orders API", () => {
  let app: INestApplication;
  const usersRepository = new InMemoryUsersRepository();
  const ordersRepository = new InMemoryOrdersRepository(usersRepository);

  beforeAll(async () => {
    process.env.JWT_SECRET = "test-jwt-secret";

    await usersRepository.create({ phone: "18840000001", role: "admin", nickname: "测试管理员" });
    await usersRepository.create({ phone: "18840000002", role: "student", nickname: "测试学员" });
    await usersRepository.create({ phone: "18840000003", role: "coach", nickname: "已上线教练" });
    await usersRepository.create({ phone: "18840000004", role: "coach", nickname: "其他教练" });
    await usersRepository.create({ phone: "18840000005", role: "student", nickname: "其他学员" });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(USER_REPOSITORY)
      .useValue(usersRepository)
      .overrideProvider(ORDERS_REPOSITORY)
      .useValue(ordersRepository)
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

  const validOrderPayload = {
    coachId: "coach_1",
    venueId: "venue_1",
    pricingId: "pricing_coach_1",
    courseDate: "2026-05-01T00:00:00.000Z",
    startTime: "2026-05-01T10:00:00.000Z",
    endTime: "2026-05-01T11:00:00.000Z",
    note: "想练高远球"
  };

  const createOrder = async () => {
    const studentToken = await login("student", "18840000002");
    const response = await request(app.getHttpServer())
      .post("/api/orders")
      .set("Authorization", `Bearer ${studentToken}`)
      .send(validOrderPayload)
      .expect(201);

    return {
      studentToken,
      order: response.body as OrderDto
    };
  };

  const createScheduledOrder = async () => {
    const coachToken = await login("coach", "18840000003");
    const created = await createOrder();

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${created.order.id}/accept`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    const paid = await request(app.getHttpServer())
      .post(`/api/orders/${created.order.id}/mock-pay`)
      .set("Authorization", `Bearer ${created.studentToken}`)
      .expect(201);

    return {
      ...created,
      coachToken,
      order: paid.body.order as OrderDto
    };
  };

  const createCompletedOrder = async () => {
    const scheduled = await createScheduledOrder();

    const completed = await request(app.getHttpServer())
      .post(`/api/coach/orders/${scheduled.order.id}/complete`)
      .set("Authorization", `Bearer ${scheduled.coachToken}`)
      .expect(201);

    return {
      ...scheduled,
      order: completed.body as OrderDto
    };
  };

  it("allows student to create order with amount from pricing", async () => {
    const { order } = await createOrder();

    expect(order.status).toBe("pending_coach_confirm");
    expect(order.paymentStatus).toBe("unpaid");
    expect(order.coachFee).toBe(30000);
    expect(order.venueFee).toBe(0);
    expect(order.platformFee).toBe(0);
    expect(order.totalAmount).toBe(30000);
    expect(order.coachIncome).toBe(30000);
    expect(order.note).toBe("想练高远球");
  });

  it("rejects invalid coach venue pricing and course time", async () => {
    const studentToken = await login("student", "18840000002");

    await request(app.getHttpServer())
      .post("/api/orders")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        ...validOrderPayload,
        coachId: "coach_offline"
      })
      .expect(400);

    await request(app.getHttpServer())
      .post("/api/orders")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        ...validOrderPayload,
        venueId: "venue_other"
      })
      .expect(400);

    await request(app.getHttpServer())
      .post("/api/orders")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        ...validOrderPayload,
        pricingId: "pricing_coach_2"
      })
      .expect(400);

    await request(app.getHttpServer())
      .post("/api/orders")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        ...validOrderPayload,
        startTime: "2026-05-01T11:00:00.000Z",
        endTime: "2026-05-01T10:00:00.000Z"
      })
      .expect(400);
  });

  it("allows student and coach to view their own orders only", async () => {
    const { studentToken, order } = await createOrder();
    const coachToken = await login("coach", "18840000003");
    const otherStudentToken = await login("student", "18840000005");
    const otherCoachToken = await login("coach", "18840000004");

    const studentOrders = await request(app.getHttpServer())
      .get("/api/orders")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);

    expect(studentOrders.body.map((item: OrderDto) => item.id)).toContain(order.id);

    await request(app.getHttpServer())
      .get(`/api/orders/${order.id}`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/orders/${order.id}`)
      .set("Authorization", `Bearer ${otherStudentToken}`)
      .expect(403);

    const coachOrders = await request(app.getHttpServer())
      .get("/api/coach/orders")
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(200);

    expect(coachOrders.body.map((item: OrderDto) => item.id)).toContain(order.id);

    await request(app.getHttpServer())
      .get(`/api/coach/orders/${order.id}`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/coach/orders/${order.id}`)
      .set("Authorization", `Bearer ${otherCoachToken}`)
      .expect(403);
  });

  it("allows coach to accept and reject own pending orders", async () => {
    const coachToken = await login("coach", "18840000003");
    const accepted = await createOrder();

    const acceptedResponse = await request(app.getHttpServer())
      .post(`/api/coach/orders/${accepted.order.id}/accept`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    expect(acceptedResponse.body.status).toBe("pending_payment");

    const rejected = await createOrder();
    const rejectedResponse = await request(app.getHttpServer())
      .post(`/api/coach/orders/${rejected.order.id}/reject`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    expect(rejectedResponse.body.status).toBe("cancelled");
  });

  it("rejects other coach processing and enforces status transitions", async () => {
    const coachToken = await login("coach", "18840000003");
    const otherCoachToken = await login("coach", "18840000004");
    const { order } = await createOrder();

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${order.id}/accept`)
      .set("Authorization", `Bearer ${otherCoachToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${order.id}/complete`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(400);

    await ordersRepository.updateOrderStatus(order.id, "scheduled");

    const completed = await request(app.getHttpServer())
      .post(`/api/coach/orders/${order.id}/complete`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    expect(completed.body.status).toBe("completed");
  });

  it("allows only the owner coach to complete scheduled orders", async () => {
    const coachToken = await login("coach", "18840000003");
    const otherCoachToken = await login("coach", "18840000004");
    const studentToken = await login("student", "18840000002");
    const adminToken = await login("admin", "18840000001");

    const pendingPayment = await createOrder();

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${pendingPayment.order.id}/accept`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${pendingPayment.order.id}/complete`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(400);

    const cancelled = await createOrder();

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${cancelled.order.id}/reject`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${cancelled.order.id}/complete`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(400);

    const scheduled = await createOrder();
    await ordersRepository.updateOrderStatus(scheduled.order.id, "scheduled");

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${scheduled.order.id}/complete`)
      .set("Authorization", `Bearer ${otherCoachToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${scheduled.order.id}/complete`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${scheduled.order.id}/complete`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(403);

    const completed = await request(app.getHttpServer())
      .post(`/api/coach/orders/${scheduled.order.id}/complete`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    expect(completed.body.status).toBe("completed");
  });

  it("allows student to mock pay pending payment order with amount from order", async () => {
    const coachToken = await login("coach", "18840000003");
    const { studentToken, order } = await createOrder();

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${order.id}/accept`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    const paid = await request(app.getHttpServer())
      .post(`/api/orders/${order.id}/mock-pay`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(201);

    expect(paid.body.order.status).toBe("scheduled");
    expect(paid.body.order.paymentStatus).toBe("mock_paid");
    expect(paid.body.payment.paymentChannel).toBe("mock");
    expect(paid.body.payment.status).toBe("success");
    expect(paid.body.payment.amount).toBe(order.totalAmount);
  });

  it("keeps mock pay idempotent without duplicate successful payments", async () => {
    const coachToken = await login("coach", "18840000003");
    const { studentToken, order } = await createOrder();

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${order.id}/accept`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    const first = await request(app.getHttpServer())
      .post(`/api/orders/${order.id}/mock-pay`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(201);

    const second = await request(app.getHttpServer())
      .post(`/api/orders/${order.id}/mock-pay`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(201);

    expect(second.body.idempotent).toBe(true);
    expect(second.body.payment.id).toBe(first.body.payment.id);
    expect(ordersRepository.successfulPaymentCount(order.id)).toBe(1);
  });

  it("rejects mock pay for non pending orders and unrelated roles", async () => {
    const coachToken = await login("coach", "18840000003");
    const adminToken = await login("admin", "18840000001");
    const otherStudentToken = await login("student", "18840000005");
    const { studentToken, order } = await createOrder();

    await request(app.getHttpServer())
      .post(`/api/orders/${order.id}/mock-pay`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${order.id}/reject`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/orders/${order.id}/mock-pay`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(400);

    const payable = await createOrder();

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${payable.order.id}/accept`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/orders/${payable.order.id}/mock-pay`)
      .set("Authorization", `Bearer ${otherStudentToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/orders/${payable.order.id}/mock-pay`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/orders/${payable.order.id}/mock-pay`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(403);
  });

  it("allows student to request refund only for own scheduled order", async () => {
    const { studentToken, order } = await createScheduledOrder();
    const otherStudentToken = await login("student", "18840000005");
    const coachToken = await login("coach", "18840000003");
    const adminToken = await login("admin", "18840000001");

    await request(app.getHttpServer())
      .post(`/api/orders/${order.id}/refunds`)
      .set("Authorization", `Bearer ${otherStudentToken}`)
      .send({
        reason: "临时有事",
        requestedAmount: 30000
      })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/orders/${order.id}/refunds`)
      .set("Authorization", `Bearer ${coachToken}`)
      .send({
        reason: "临时有事"
      })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/orders/${order.id}/refunds`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        reason: "临时有事"
      })
      .expect(403);

    const refund = await request(app.getHttpServer())
      .post(`/api/orders/${order.id}/refunds`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        reason: "临时有事",
        description: "当天无法到场",
        requestedAmount: 30000
      })
      .expect(201);

    expect(refund.body.status).toBe("pending");
    expect(refund.body.requestedAmount).toBe(30000);
    expect(refund.body.order.status).toBe("refunding");

    await request(app.getHttpServer())
      .post(`/api/orders/${order.id}/refunds`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        reason: "重复申请"
      })
      .expect(400);
  });

  it("rejects refund requests for unpaid completed cancelled and over amount orders", async () => {
    const coachToken = await login("coach", "18840000003");
    const pendingPayment = await createOrder();

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${pendingPayment.order.id}/accept`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/orders/${pendingPayment.order.id}/refunds`)
      .set("Authorization", `Bearer ${pendingPayment.studentToken}`)
      .send({
        reason: "未支付退款"
      })
      .expect(400);

    const completed = await createScheduledOrder();

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${completed.order.id}/complete`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/orders/${completed.order.id}/refunds`)
      .set("Authorization", `Bearer ${completed.studentToken}`)
      .send({
        reason: "已完成退款"
      })
      .expect(400);

    const cancelled = await createOrder();

    await request(app.getHttpServer())
      .post(`/api/coach/orders/${cancelled.order.id}/reject`)
      .set("Authorization", `Bearer ${coachToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/orders/${cancelled.order.id}/refunds`)
      .set("Authorization", `Bearer ${cancelled.studentToken}`)
      .send({
        reason: "已取消退款"
      })
      .expect(400);

    const scheduled = await createScheduledOrder();

    await request(app.getHttpServer())
      .post(`/api/orders/${scheduled.order.id}/refunds`)
      .set("Authorization", `Bearer ${scheduled.studentToken}`)
      .send({
        reason: "金额超额",
        requestedAmount: 30001
      })
      .expect(400);
  });

  it("allows admin to list approve reject and partially approve refunds", async () => {
    const adminToken = await login("admin", "18840000001");
    const beforeLogs = ordersRepository.adminLogEntries();
    const fullRefundOrder = await createScheduledOrder();

    const fullRefund = await request(app.getHttpServer())
      .post(`/api/orders/${fullRefundOrder.order.id}/refunds`)
      .set("Authorization", `Bearer ${fullRefundOrder.studentToken}`)
      .send({
        reason: "全额退款",
        requestedAmount: 30000
      })
      .expect(201);

    const list = await request(app.getHttpServer())
      .get("/api/admin/refunds")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(list.body.items.map((item: RefundDto) => item.id)).toContain(fullRefund.body.id);

    await request(app.getHttpServer())
      .get(`/api/admin/refunds/${fullRefund.body.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    const approved = await request(app.getHttpServer())
      .post(`/api/admin/refunds/${fullRefund.body.id}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        approvedAmount: 30000,
        remark: "同意全额退款"
      })
      .expect(201);

    expect(approved.body.status).toBe("completed");
    expect(approved.body.approvedAmount).toBe(30000);
    expect(approved.body.order.status).toBe("refunded");
    expect(approved.body.order.paymentStatus).toBe("refunded");

    const rejectRefundOrder = await createScheduledOrder();
    const rejectRefund = await request(app.getHttpServer())
      .post(`/api/orders/${rejectRefundOrder.order.id}/refunds`)
      .set("Authorization", `Bearer ${rejectRefundOrder.studentToken}`)
      .send({
        reason: "想拒绝的退款"
      })
      .expect(201);

    const rejected = await request(app.getHttpServer())
      .post(`/api/admin/refunds/${rejectRefund.body.id}/reject`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        remark: "不符合退款规则"
      })
      .expect(201);

    expect(rejected.body.status).toBe("rejected");
    expect(rejected.body.order.status).toBe("scheduled");

    const partialRefundOrder = await createScheduledOrder();
    const partialRefund = await request(app.getHttpServer())
      .post(`/api/orders/${partialRefundOrder.order.id}/refunds`)
      .set("Authorization", `Bearer ${partialRefundOrder.studentToken}`)
      .send({
        reason: "部分退款",
        requestedAmount: 20000
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/admin/refunds/${partialRefund.body.id}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        approvedAmount: 30001,
        remark: "超额"
      })
      .expect(400);

    const partialApproved = await request(app.getHttpServer())
      .post(`/api/admin/refunds/${partialRefund.body.id}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        approvedAmount: 10000,
        remark: "同意部分退款"
      })
      .expect(201);

    expect(partialApproved.body.status).toBe("completed");
    expect(partialApproved.body.approvedAmount).toBe(10000);
    expect(partialApproved.body.order.status).toBe("scheduled");
    expect(partialApproved.body.order.paymentStatus).toBe("partial_refunded");
    expect(ordersRepository.adminLogEntries()).toBe(beforeLogs + 3);
  });

  it("allows only admins to read dashboard summary", async () => {
    const adminToken = await login("admin", "18840000001");
    const studentToken = await login("student", "18840000002");

    await request(app.getHttpServer())
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(403);

    const dashboard = await request(app.getHttpServer())
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(dashboard.body.registeredStudentCount).toBeGreaterThanOrEqual(2);
    expect(dashboard.body.registeredCoachCount).toBeGreaterThanOrEqual(2);
    expect(dashboard.body.approvedCoachCount).toBe(1);
    expect(dashboard.body.activeVenueCount).toBe(1);
    expect(dashboard.body.totalOrderCount).toBeGreaterThan(0);

    const summary = await request(app.getHttpServer())
      .get("/api/admin/dashboard/summary")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(summary.body.totalOrderCount).toBe(dashboard.body.totalOrderCount);
  });

  it("allows admins to list orders with filters and rejects non admins", async () => {
    const adminToken = await login("admin", "18840000001");
    const studentToken = await login("student", "18840000002");
    const scheduled = await createScheduledOrder();

    await request(app.getHttpServer())
      .get("/api/admin/orders")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(403);

    const byStatusPaymentAndKeyword = await request(app.getHttpServer())
      .get(
        `/api/admin/orders?status=scheduled&paymentStatus=mock_paid&keyword=${encodeURIComponent(scheduled.order.orderNo)}&page=1&pageSize=5`
      )
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(byStatusPaymentAndKeyword.body.total).toBe(1);
    expect(byStatusPaymentAndKeyword.body.items[0].id).toBe(scheduled.order.id);

    const byCoachRealName = await request(app.getHttpServer())
      .get("/api/admin/orders?keyword=王真实&dateFrom=2020-01-01&dateTo=2999-01-01")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(byCoachRealName.body.total).toBeGreaterThan(0);

    const futureDate = await request(app.getHttpServer())
      .get(`/api/admin/orders?keyword=${encodeURIComponent(scheduled.order.orderNo)}&dateFrom=2999-01-01`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(futureDate.body.total).toBe(0);
  });

  it("allows admins to read order detail with payments refunds and reviews", async () => {
    const adminToken = await login("admin", "18840000001");
    const studentToken = await login("student", "18840000002");
    const refunding = await createScheduledOrder();
    const refund = await request(app.getHttpServer())
      .post(`/api/orders/${refunding.order.id}/refunds`)
      .set("Authorization", `Bearer ${refunding.studentToken}`)
      .send({
        reason: "查看订单详情退款"
      })
      .expect(201);
    const completed = await createCompletedOrder();
    const review = await request(app.getHttpServer())
      .post(`/api/orders/${completed.order.id}/reviews`)
      .set("Authorization", `Bearer ${completed.studentToken}`)
      .send({
        rating: 4,
        content: "后台详情可见评价"
      })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/api/admin/orders/${refunding.order.id}`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(403);

    const refundingDetail = await request(app.getHttpServer())
      .get(`/api/admin/orders/${refunding.order.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(refundingDetail.body.payments).toHaveLength(1);
    expect(refundingDetail.body.refunds.map((item: RefundDto) => item.id)).toContain(refund.body.id);
    expect(refundingDetail.body.reviews).toHaveLength(0);

    const completedDetail = await request(app.getHttpServer())
      .get(`/api/admin/orders/${completed.order.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(completedDetail.body.payments).toHaveLength(1);
    expect(completedDetail.body.refunds).toHaveLength(0);
    expect(completedDetail.body.reviews.map((item: ReviewDto) => item.id)).toContain(review.body.id);
  });

  it("allows student to review own completed order once and updates coach rating", async () => {
    const beforeRating = ordersRepository.coachRating("coach_1");
    const first = await createCompletedOrder();
    const second = await createCompletedOrder();

    const firstReview = await request(app.getHttpServer())
      .post(`/api/orders/${first.order.id}/reviews`)
      .set("Authorization", `Bearer ${first.studentToken}`)
      .send({
        rating: 5,
        professionalismScore: 5,
        communicationScore: 4,
        punctualityScore: 5,
        content: "教练很专业"
      })
      .expect(201);

    expect(firstReview.body.rating).toBe(5);
    expect(firstReview.body.content).toBe("教练很专业");

    await request(app.getHttpServer())
      .post(`/api/orders/${first.order.id}/reviews`)
      .set("Authorization", `Bearer ${first.studentToken}`)
      .send({
        rating: 4
      })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/orders/${second.order.id}/reviews`)
      .set("Authorization", `Bearer ${second.studentToken}`)
      .send({
        rating: 3
      })
      .expect(201);

    const afterRating = ordersRepository.coachRating("coach_1");
    const expectedScore = Math.round(((beforeRating.ratingScore / 100) * beforeRating.ratingCount + 8) / (beforeRating.ratingCount + 2) * 100);

    expect(afterRating.ratingCount).toBe(beforeRating.ratingCount + 2);
    expect(afterRating.ratingScore).toBe(expectedScore);

    const reviews = await request(app.getHttpServer()).get("/api/coaches/coach_1/reviews").expect(200);

    expect(reviews.body.items.map((item: ReviewDto) => item.id)).toContain(firstReview.body.id);
  });

  it("rejects reviews from unrelated roles and non completed orders", async () => {
    const scheduled = await createScheduledOrder();
    const completed = await createCompletedOrder();
    const otherStudentToken = await login("student", "18840000005");
    const coachToken = await login("coach", "18840000003");
    const adminToken = await login("admin", "18840000001");

    await request(app.getHttpServer())
      .post(`/api/orders/${scheduled.order.id}/reviews`)
      .set("Authorization", `Bearer ${scheduled.studentToken}`)
      .send({
        rating: 5
      })
      .expect(400);

    const refunded = await createScheduledOrder();
    const refund = await request(app.getHttpServer())
      .post(`/api/orders/${refunded.order.id}/refunds`)
      .set("Authorization", `Bearer ${refunded.studentToken}`)
      .send({
        reason: "退款后不能评价"
      })
      .expect(201);
    const adminTokenForRefund = await login("admin", "18840000001");

    await request(app.getHttpServer())
      .post(`/api/admin/refunds/${refund.body.id}/approve`)
      .set("Authorization", `Bearer ${adminTokenForRefund}`)
      .send({
        approvedAmount: refunded.order.totalAmount
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/orders/${refunded.order.id}/reviews`)
      .set("Authorization", `Bearer ${refunded.studentToken}`)
      .send({
        rating: 5
      })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/orders/${completed.order.id}/reviews`)
      .set("Authorization", `Bearer ${otherStudentToken}`)
      .send({
        rating: 5
      })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/orders/${completed.order.id}/reviews`)
      .set("Authorization", `Bearer ${coachToken}`)
      .send({
        rating: 5
      })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/orders/${completed.order.id}/reviews`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        rating: 5
      })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/orders/${completed.order.id}/reviews`)
      .set("Authorization", `Bearer ${completed.studentToken}`)
      .send({
        rating: 6
      })
      .expect(400);
  });
});
