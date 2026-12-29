import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { OrderPaymentStatus, OrderStatus, RefundStatus } from "@mengbi/database";
import type { AuthUser } from "../users/users.repository";
import { ORDERS_REPOSITORY, type OrderDto, type OrderPricingDto, type OrdersRepository } from "./orders.repository";

export type CreateOrderInput = {
  coachId?: string;
  venueId?: string;
  pricingId?: string;
  courseDate?: string;
  startTime?: string;
  endTime?: string;
  note?: string | null;
};

export type CreateRefundInput = {
  reason?: string;
  description?: string | null;
  requestedAmount?: number | string | null;
};

export type ListRefundsQuery = {
  status?: RefundStatus;
};

export type ListAdminOrdersQuery = {
  status?: OrderStatus;
  paymentStatus?: OrderPaymentStatus;
  keyword?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number | string;
  pageSize?: number | string;
};

export type ApproveRefundInput = {
  approvedAmount?: number | string | null;
  remark?: string | null;
};

export type RejectRefundInput = {
  remark?: string | null;
};

export type CreateReviewInput = {
  rating?: number | string;
  professionalismScore?: number | string | null;
  communicationScore?: number | string | null;
  punctualityScore?: number | string | null;
  content?: string | null;
};

@Injectable()
export class OrdersService {
  constructor(@Inject(ORDERS_REPOSITORY) private readonly ordersRepository: OrdersRepository) {}

  async createOrder(user: AuthUser, input: CreateOrderInput) {
    if (user.role !== "student") {
      throw new ForbiddenException("只有学员可以创建预约订单");
    }

    const coachId = this.requiredString(input.coachId, "教练 ID 不能为空");
    const venueId = this.requiredString(input.venueId, "场地 ID 不能为空");
    const pricingId = this.requiredString(input.pricingId, "课程价格 ID 不能为空");
    const coach = await this.ordersRepository.findAvailableCoachById(coachId);

    if (!coach) {
      throw new BadRequestException("只能预约已审核且在线展示的教练");
    }

    const coachVenue = coach.venues.find((item) => item.venueId === venueId && item.status === "active");

    if (!coachVenue) {
      throw new BadRequestException("只能选择该教练 active 的授课场地");
    }

    const pricing = await this.ordersRepository.findPricingById(pricingId);

    if (!this.isActiveCoachPricing(pricing, coach.id)) {
      throw new BadRequestException("只能选择该教练 active 的课程价格");
    }

    const { courseDate, startTime, endTime, durationMinutes } = this.normalizeCourseTime(input);
    const coachFee = pricing.price;
    const venueFee = 0;
    const platformFee = 0;

    return this.ordersRepository.createOrder({
      orderNo: this.createOrderNo(),
      studentId: user.id,
      coachId: coach.id,
      venueId: coachVenue.venueId,
      courseDate,
      startTime,
      endTime,
      durationMinutes,
      coachFee,
      venueFee,
      includeVenueFee: pricing.includeVenueFee,
      platformFee,
      totalAmount: coachFee + venueFee,
      coachIncome: coachFee,
      note: input.note?.trim() || null
    });
  }

  async listStudentOrders(user: AuthUser) {
    if (user.role !== "student") {
      throw new ForbiddenException("只有学员可以查看学员订单列表");
    }

    return this.ordersRepository.listStudentOrders(user.id);
  }

  async getStudentOrder(user: AuthUser, id: string) {
    if (user.role !== "student") {
      throw new ForbiddenException("只有学员可以查看学员订单详情");
    }

    const order = await this.ensureOrder(id);

    if (order.studentId !== user.id) {
      throw new ForbiddenException("只能查看自己的订单");
    }

    return order;
  }

  async listCoachOrders(user: AuthUser) {
    if (user.role !== "coach") {
      throw new ForbiddenException("只有教练可以查看教练订单列表");
    }

    return this.ordersRepository.listCoachOrders(user.id);
  }

  async getAdminDashboard(user: AuthUser) {
    this.ensureAdmin(user);
    return this.ordersRepository.getAdminDashboardSummary();
  }

  async listAdminOrders(user: AuthUser, query: ListAdminOrdersQuery) {
    this.ensureAdmin(user);
    return this.ordersRepository.listAdminOrders({
      status: this.optionalOrderStatus(query.status),
      paymentStatus: this.optionalOrderPaymentStatus(query.paymentStatus),
      keyword: query.keyword?.trim() || undefined,
      dateFrom: this.optionalDateBound(query.dateFrom, "开始日期不正确"),
      dateTo: this.optionalDateBound(query.dateTo, "结束日期不正确", true),
      page: this.optionalPageInteger(query.page, 1, 1, 100000, "页码必须为正整数"),
      pageSize: this.optionalPageInteger(query.pageSize, 20, 1, 100, "每页数量必须为 1 到 100 的整数")
    });
  }

  async getAdminOrder(user: AuthUser, id: string) {
    this.ensureAdmin(user);
    const order = await this.ordersRepository.findAdminOrderById(id);

    if (!order) {
      throw new NotFoundException("订单不存在");
    }

    return order;
  }

  async getCoachOrder(user: AuthUser, id: string) {
    const order = await this.ensureCoachOrder(user, id);
    return order;
  }

  async acceptOrder(user: AuthUser, id: string) {
    const order = await this.ensureCoachOrder(user, id);
    this.ensureStatus(order, "pending_coach_confirm", "只有待教练确认订单可以确认");
    return this.ordersRepository.updateOrderStatus(order.id, "pending_payment");
  }

  async rejectOrder(user: AuthUser, id: string) {
    const order = await this.ensureCoachOrder(user, id);
    this.ensureStatus(order, "pending_coach_confirm", "只有待教练确认订单可以拒绝");
    return this.ordersRepository.updateOrderStatus(order.id, "cancelled");
  }

  async completeOrder(user: AuthUser, id: string) {
    const order = await this.ensureCoachOrder(user, id);
    this.ensureStatus(order, "scheduled", "只有 scheduled 订单可以确认完成");
    return this.ordersRepository.updateOrderStatus(order.id, "completed");
  }

  async mockPayOrder(user: AuthUser, id: string) {
    if (user.role !== "student") {
      throw new ForbiddenException("只有订单所属学员可以支付订单");
    }

    const order = await this.ensureOrder(id);

    if (order.studentId !== user.id) {
      throw new ForbiddenException("只能支付自己的订单");
    }

    const existingPayment = await this.ordersRepository.findSuccessfulPaymentByOrderId(order.id);

    if (order.status === "scheduled" && order.paymentStatus === "mock_paid" && existingPayment) {
      return {
        order,
        payment: existingPayment,
        idempotent: true
      };
    }

    this.ensureStatus(order, "pending_payment", "只有 pending_payment 状态的订单可以支付");

    return this.ordersRepository.mockPayOrder(order.id, this.createPaymentNo());
  }

  async createRefund(user: AuthUser, orderId: string, input: CreateRefundInput) {
    if (user.role !== "student") {
      throw new ForbiddenException("只有订单所属学员可以申请退款");
    }

    const order = await this.ensureOrder(orderId);

    if (order.studentId !== user.id) {
      throw new ForbiddenException("只能为自己的订单申请退款");
    }

    this.ensureStatus(order, "scheduled", "只有 scheduled 状态订单可以申请退款");

    const payment = await this.ordersRepository.findSuccessfulPaymentByOrderId(order.id);

    if (!payment) {
      throw new BadRequestException("订单未支付，不能申请退款");
    }

    const existingRefund = await this.ordersRepository.findPendingRefundByOrderId(order.id);

    if (existingRefund) {
      throw new BadRequestException("该订单已有待处理退款申请");
    }

    const requestedAmount = this.optionalPositiveInteger(input.requestedAmount, order.totalAmount, "退款金额必须为正整数");

    if (requestedAmount > payment.amount) {
      throw new BadRequestException("退款金额不能超过订单实付金额");
    }

    return this.ordersRepository.createRefund({
      orderId: order.id,
      applicantId: user.id,
      reason: this.requiredString(input.reason, "退款原因不能为空"),
      description: input.description?.trim() || null,
      requestedAmount
    });
  }

  async listRefunds(user: AuthUser, query: ListRefundsQuery) {
    this.ensureAdmin(user);
    return {
      items: await this.ordersRepository.listRefunds(this.optionalRefundStatus(query.status))
    };
  }

  async getRefund(user: AuthUser, id: string) {
    this.ensureAdmin(user);
    return this.ensureRefund(id);
  }

  async approveRefund(user: AuthUser, id: string, input: ApproveRefundInput) {
    this.ensureAdmin(user);
    const refund = await this.ensureRefund(id);

    if (refund.status !== "pending") {
      throw new BadRequestException("只有 pending 退款可以处理");
    }

    if (refund.order.status !== "refunding") {
      throw new BadRequestException("只有 refunding 订单可以处理退款");
    }

    const payment = await this.ordersRepository.findSuccessfulPaymentByOrderId(refund.orderId);

    if (!payment) {
      throw new BadRequestException("订单未找到有效支付记录");
    }

    const approvedAmount = this.optionalPositiveInteger(input.approvedAmount, refund.requestedAmount, "同意退款金额必须为正整数");

    if (approvedAmount > payment.amount) {
      throw new BadRequestException("同意退款金额不能超过订单实付金额");
    }

    if (approvedAmount > refund.requestedAmount) {
      throw new BadRequestException("同意退款金额不能超过申请退款金额");
    }

    const isFullRefund = approvedAmount === payment.amount;

    return this.ordersRepository.completeRefund({
      refundId: refund.id,
      adminId: user.id,
      approvedAmount,
      adminRemark: input.remark?.trim() || null,
      orderStatus: isFullRefund ? "refunded" : "scheduled",
      paymentStatus: isFullRefund ? "refunded" : "partial_refunded",
      actionType: isFullRefund ? "refund_approved_full" : "refund_approved_partial"
    });
  }

  async rejectRefund(user: AuthUser, id: string, input: RejectRefundInput) {
    this.ensureAdmin(user);
    const refund = await this.ensureRefund(id);

    if (refund.status !== "pending") {
      throw new BadRequestException("只有 pending 退款可以处理");
    }

    if (refund.order.status !== "refunding") {
      throw new BadRequestException("只有 refunding 订单可以拒绝退款");
    }

    return this.ordersRepository.rejectRefund({
      refundId: refund.id,
      adminId: user.id,
      adminRemark: input.remark?.trim() || null
    });
  }

  async createReview(user: AuthUser, orderId: string, input: CreateReviewInput) {
    if (user.role !== "student") {
      throw new ForbiddenException("只有订单所属学员可以评价订单");
    }

    const order = await this.ensureOrder(orderId);

    if (order.studentId !== user.id) {
      throw new ForbiddenException("只能评价自己的订单");
    }

    this.ensureStatus(order, "completed", "只有 completed 状态订单可以评价");

    const existingReview = await this.ordersRepository.findReviewByOrderId(order.id);

    if (existingReview) {
      throw new BadRequestException("该订单已经评价过");
    }

    return this.ordersRepository.createReview({
      orderId: order.id,
      studentId: user.id,
      coachId: order.coachId,
      rating: this.rating(input.rating, "评分必须在 1 到 5 之间"),
      professionalismScore: this.optionalRating(input.professionalismScore, "专业度评分必须在 1 到 5 之间"),
      communicationScore: this.optionalRating(input.communicationScore, "沟通评分必须在 1 到 5 之间"),
      punctualityScore: this.optionalRating(input.punctualityScore, "守时评分必须在 1 到 5 之间"),
      content: input.content?.trim() || null
    });
  }

  async listCoachReviews(coachId: string) {
    return {
      items: await this.ordersRepository.listCoachReviews(coachId)
    };
  }

  private async ensureOrder(id: string) {
    const order = await this.ordersRepository.findOrderById(id);

    if (!order) {
      throw new NotFoundException("订单不存在");
    }

    return order;
  }

  private async ensureRefund(id: string) {
    const refund = await this.ordersRepository.findRefundById(id);

    if (!refund) {
      throw new NotFoundException("退款申请不存在");
    }

    return refund;
  }

  private async ensureCoachOrder(user: AuthUser, id: string) {
    if (user.role !== "coach") {
      throw new ForbiddenException("只有教练可以处理教练订单");
    }

    const order = await this.ensureOrder(id);

    if (order.coach.userId !== user.id) {
      throw new ForbiddenException("只能查看和处理自己的订单");
    }

    return order;
  }

  private ensureStatus(order: OrderDto, expected: OrderStatus, message: string) {
    if (order.status !== expected) {
      throw new BadRequestException(message);
    }
  }

  private ensureAdmin(user: AuthUser) {
    if (user.role !== "admin") {
      throw new ForbiddenException("只有管理员可以访问后台功能");
    }
  }

  private normalizeCourseTime(input: CreateOrderInput) {
    const courseDate = this.parseDate(input.courseDate, "课程日期不正确");
    const startTime = this.parseDate(input.startTime, "开始时间不正确");
    const endTime = this.parseDate(input.endTime, "结束时间不正确");

    if (startTime.getTime() >= endTime.getTime()) {
      throw new BadRequestException("开始时间必须早于结束时间");
    }

    const durationMinutes = Math.round((endTime.getTime() - startTime.getTime()) / 60000);

    return {
      courseDate,
      startTime,
      endTime,
      durationMinutes
    };
  }

  private parseDate(value: string | undefined, message: string) {
    const date = new Date(this.requiredString(value, message));

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(message);
    }

    return date;
  }

  private requiredString(value: string | undefined, message: string) {
    const normalized = value?.trim();

    if (!normalized) {
      throw new BadRequestException(message);
    }

    return normalized;
  }

  private optionalPositiveInteger(value: number | string | null | undefined, fallback: number, message: string) {
    if (value === null || value === undefined || value === "") {
      return fallback;
    }

    const parsed = Number(value);

    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new BadRequestException(message);
    }

    return parsed;
  }

  private optionalRefundStatus(value: RefundStatus | undefined) {
    if (!value) {
      return undefined;
    }

    const statuses: RefundStatus[] = ["pending", "approved", "rejected", "completed"];

    if (!statuses.includes(value)) {
      throw new BadRequestException("退款状态不正确");
    }

    return value;
  }

  private optionalOrderStatus(value: OrderStatus | undefined) {
    if (!value) {
      return undefined;
    }

    const statuses: OrderStatus[] = [
      "pending_coach_confirm",
      "pending_payment",
      "scheduled",
      "completed",
      "cancelled",
      "refunding",
      "refunded",
      "dispute"
    ];

    if (!statuses.includes(value)) {
      throw new BadRequestException("订单状态不正确");
    }

    return value;
  }

  private optionalOrderPaymentStatus(value: OrderPaymentStatus | undefined) {
    if (!value) {
      return undefined;
    }

    const statuses: OrderPaymentStatus[] = ["unpaid", "mock_paid", "refunded", "partial_refunded"];

    if (!statuses.includes(value)) {
      throw new BadRequestException("支付状态不正确");
    }

    return value;
  }

  private optionalDateBound(value: string | undefined, message: string, endOfDay = false) {
    if (!value) {
      return undefined;
    }

    const normalized = value.trim();
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(normalized);
    const date = new Date(dateOnly ? `${normalized}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z` : normalized);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(message);
    }

    return date;
  }

  private optionalPageInteger(
    value: number | string | undefined,
    fallback: number,
    min: number,
    max: number,
    message: string
  ) {
    if (value === undefined || value === "") {
      return fallback;
    }

    const parsed = Number(value);

    if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
      throw new BadRequestException(message);
    }

    return parsed;
  }

  private rating(value: number | string | undefined, message: string) {
    const parsed = Number(value);

    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 5) {
      throw new BadRequestException(message);
    }

    return parsed;
  }

  private optionalRating(value: number | string | null | undefined, message: string) {
    if (value === null || value === undefined || value === "") {
      return null;
    }

    return this.rating(value, message);
  }

  private isActiveCoachPricing(
    pricing: OrderPricingDto | null,
    coachId: string
  ): pricing is OrderPricingDto {
    return Boolean(pricing && pricing.coachId === coachId && pricing.status === "active");
  }

  private createOrderNo() {
    const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `MB${timestamp}${suffix}`;
  }

  private createPaymentNo() {
    const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `MP${timestamp}${suffix}`;
  }
}
