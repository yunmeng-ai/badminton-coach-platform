import type {
  CoachLevel,
  CoachVerificationStatus,
  CourseType,
  OrderPaymentStatus,
  OrderStatus,
  PaymentChannel,
  PaymentRecordStatus,
  PricingStatus,
  RefundStatus,
  SportType,
  UserRole,
  VenueStatus
} from "@mengbi/database";

export const ORDERS_REPOSITORY = Symbol("ORDERS_REPOSITORY");

export type OrderUserDto = {
  id: string;
  phone: string;
  role: UserRole;
  nickname: string | null;
  avatarUrl: string | null;
};

export type OrderCoachDto = {
  id: string;
  userId: string;
  realName: string | null;
  displayName: string;
  level: CoachLevel;
  verificationStatus: CoachVerificationStatus;
  status: "online" | "offline" | "draft" | "suspended";
  user: OrderUserDto;
};

export type OrderVenueDto = {
  id: string;
  name: string;
  city: string;
  district: string | null;
  address: string;
  status: VenueStatus;
};

export type OrderPricingDto = {
  id: string;
  coachId: string;
  courseType: CourseType;
  durationMinutes: number;
  price: number;
  includeVenueFee: boolean;
  description: string | null;
  status: PricingStatus;
};

export type OrderAvailableCoachDto = OrderCoachDto & {
  venues: Array<{
    venueId: string;
    status: "active" | "inactive";
    venue: OrderVenueDto;
  }>;
  pricing: OrderPricingDto[];
};

export type OrderDto = {
  id: string;
  orderNo: string;
  studentId: string;
  student: OrderUserDto;
  coachId: string;
  coach: OrderCoachDto;
  venueId: string;
  venue: OrderVenueDto;
  sportType: SportType;
  courseDate: Date;
  startTime: Date;
  endTime: Date;
  durationMinutes: number;
  coachFee: number;
  venueFee: number;
  includeVenueFee: boolean;
  platformFee: number;
  totalAmount: number;
  coachIncome: number;
  note: string | null;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateOrderData = {
  orderNo: string;
  studentId: string;
  coachId: string;
  venueId: string;
  courseDate: Date;
  startTime: Date;
  endTime: Date;
  durationMinutes: number;
  coachFee: number;
  venueFee: number;
  includeVenueFee: boolean;
  platformFee: number;
  totalAmount: number;
  coachIncome: number;
  note: string | null;
};

export type PaymentDto = {
  id: string;
  orderId: string;
  paymentNo: string;
  paymentChannel: PaymentChannel;
  amount: number;
  status: PaymentRecordStatus;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type MockPayResult = {
  order: OrderDto;
  payment: PaymentDto;
  idempotent: boolean;
};

export type RefundDto = {
  id: string;
  orderId: string;
  order: OrderDto;
  applicantId: string;
  applicant: OrderUserDto;
  reason: string;
  description: string | null;
  evidenceUrls: string[];
  requestedAmount: number;
  approvedAmount: number | null;
  status: RefundStatus;
  adminId: string | null;
  admin: OrderUserDto | null;
  adminRemark: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ReviewDto = {
  id: string;
  orderId: string;
  order?: OrderDto;
  studentId: string;
  student: OrderUserDto;
  coachId: string;
  rating: number;
  professionalismScore: number | null;
  communicationScore: number | null;
  punctualityScore: number | null;
  content: string | null;
  images: string[];
  createdAt: Date;
  updatedAt: Date;
};

export type AdminOrderListQuery = {
  status?: OrderStatus;
  paymentStatus?: OrderPaymentStatus;
  keyword?: string;
  dateFrom?: Date;
  dateTo?: Date;
  page: number;
  pageSize: number;
};

export type AdminOrderListResult = {
  items: OrderDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type AdminOrderRefundDto = Omit<RefundDto, "order">;

export type AdminOrderReviewDto = Omit<ReviewDto, "order">;

export type AdminOrderDetailDto = OrderDto & {
  payments: PaymentDto[];
  refunds: AdminOrderRefundDto[];
  reviews: AdminOrderReviewDto[];
};

export type AdminDashboardSummaryDto = {
  registeredStudentCount: number;
  registeredCoachCount: number;
  approvedCoachCount: number;
  pendingCoachCount: number;
  activeVenueCount: number;
  totalOrderCount: number;
  pendingCoachConfirmOrderCount: number;
  pendingPaymentOrderCount: number;
  scheduledOrderCount: number;
  completedOrderCount: number;
  refundingOrderCount: number;
  refundedOrderCount: number;
  gmv: number;
  mockPaidAmount: number;
  averageCoachRating: number;
};

export type CreateRefundData = {
  orderId: string;
  applicantId: string;
  reason: string;
  description: string | null;
  requestedAmount: number;
};

export type CreateReviewData = {
  orderId: string;
  studentId: string;
  coachId: string;
  rating: number;
  professionalismScore: number | null;
  communicationScore: number | null;
  punctualityScore: number | null;
  content: string | null;
};

export type CompleteRefundData = {
  refundId: string;
  adminId: string;
  approvedAmount: number;
  adminRemark: string | null;
  orderStatus: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  actionType: string;
};

export type RejectRefundData = {
  refundId: string;
  adminId: string;
  adminRemark: string | null;
};

export type OrdersRepository = {
  findAvailableCoachById(coachId: string): Promise<OrderAvailableCoachDto | null>;
  findPricingById(pricingId: string): Promise<OrderPricingDto | null>;
  createOrder(input: CreateOrderData): Promise<OrderDto>;
  listStudentOrders(studentId: string): Promise<OrderDto[]>;
  listCoachOrders(coachUserId: string): Promise<OrderDto[]>;
  findOrderById(id: string): Promise<OrderDto | null>;
  listAdminOrders(query: AdminOrderListQuery): Promise<AdminOrderListResult>;
  findAdminOrderById(id: string): Promise<AdminOrderDetailDto | null>;
  getAdminDashboardSummary(): Promise<AdminDashboardSummaryDto>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<OrderDto>;
  findSuccessfulPaymentByOrderId(orderId: string): Promise<PaymentDto | null>;
  mockPayOrder(orderId: string, paymentNo: string): Promise<MockPayResult>;
  findPendingRefundByOrderId(orderId: string): Promise<RefundDto | null>;
  createRefund(input: CreateRefundData): Promise<RefundDto>;
  listRefunds(status?: RefundStatus): Promise<RefundDto[]>;
  findRefundById(id: string): Promise<RefundDto | null>;
  completeRefund(input: CompleteRefundData): Promise<RefundDto>;
  rejectRefund(input: RejectRefundData): Promise<RefundDto>;
  findReviewByOrderId(orderId: string): Promise<ReviewDto | null>;
  createReview(input: CreateReviewData): Promise<ReviewDto>;
  listCoachReviews(coachId: string): Promise<ReviewDto[]>;
};
