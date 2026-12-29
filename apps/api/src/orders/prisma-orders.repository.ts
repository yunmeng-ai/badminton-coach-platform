import { Inject, Injectable } from "@nestjs/common";
import type { Prisma, OrderStatus, RefundStatus } from "@mengbi/database";
import { PrismaService } from "../database/prisma.service";
import type {
  AdminDashboardSummaryDto,
  AdminOrderDetailDto,
  AdminOrderListQuery,
  AdminOrderListResult,
  CreateOrderData,
  CompleteRefundData,
  CreateRefundData,
  CreateReviewData,
  MockPayResult,
  OrderAvailableCoachDto,
  OrderDto,
  OrderPricingDto,
  OrdersRepository,
  PaymentDto,
  RefundDto,
  RejectRefundData,
  ReviewDto
} from "./orders.repository";

const orderUserSelect = {
  id: true,
  phone: true,
  role: true,
  nickname: true,
  avatarUrl: true
} satisfies Prisma.UserSelect;

const orderVenueSelect = {
  id: true,
  name: true,
  city: true,
  district: true,
  address: true,
  status: true
} satisfies Prisma.VenueSelect;

const orderCoachSelect = {
  id: true,
  userId: true,
  realName: true,
  displayName: true,
  level: true,
  verificationStatus: true,
  status: true,
  user: {
    select: orderUserSelect
  }
} satisfies Prisma.CoachProfileSelect;

const orderInclude = {
  student: {
    select: orderUserSelect
  },
  coach: {
    select: orderCoachSelect
  },
  venue: {
    select: orderVenueSelect
  }
} satisfies Prisma.OrderInclude;

const refundInclude = {
  order: {
    include: orderInclude
  },
  applicant: {
    select: orderUserSelect
  },
  admin: {
    select: orderUserSelect
  }
} satisfies Prisma.RefundInclude;

const reviewInclude = {
  student: {
    select: orderUserSelect
  },
  order: {
    include: orderInclude
  }
} satisfies Prisma.ReviewInclude;

const adminOrderRefundInclude = {
  applicant: {
    select: orderUserSelect
  },
  admin: {
    select: orderUserSelect
  }
} satisfies Prisma.RefundInclude;

const adminOrderReviewInclude = {
  student: {
    select: orderUserSelect
  }
} satisfies Prisma.ReviewInclude;

const adminOrderDetailInclude = {
  ...orderInclude,
  payments: {
    where: {
      deletedAt: null
    },
    orderBy: {
      createdAt: "desc"
    }
  },
  refunds: {
    where: {
      deletedAt: null
    },
    include: adminOrderRefundInclude,
    orderBy: {
      createdAt: "desc"
    }
  },
  reviews: {
    where: {
      deletedAt: null
    },
    include: adminOrderReviewInclude,
    orderBy: {
      createdAt: "desc"
    }
  }
} satisfies Prisma.OrderInclude;

@Injectable()
export class PrismaOrdersRepository implements OrdersRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findAvailableCoachById(coachId: string): Promise<OrderAvailableCoachDto | null> {
    return this.prisma.coachProfile.findFirst({
      where: {
        id: coachId,
        deletedAt: null,
        verificationStatus: "approved",
        status: "online"
      },
      select: {
        ...orderCoachSelect,
        venues: {
          where: {
            deletedAt: null,
            status: "active",
            venue: {
              deletedAt: null,
              status: "active"
            }
          },
          select: {
            venueId: true,
            status: true,
            venue: {
              select: orderVenueSelect
            }
          }
        },
        pricing: {
          where: {
            deletedAt: null,
            status: "active"
          },
          select: {
            id: true,
            coachId: true,
            courseType: true,
            durationMinutes: true,
            price: true,
            includeVenueFee: true,
            description: true,
            status: true
          }
        }
      }
    }) as Promise<OrderAvailableCoachDto | null>;
  }

  findPricingById(pricingId: string): Promise<OrderPricingDto | null> {
    return this.prisma.coachPricing.findFirst({
      where: {
        id: pricingId,
        deletedAt: null
      },
      select: {
        id: true,
        coachId: true,
        courseType: true,
        durationMinutes: true,
        price: true,
        includeVenueFee: true,
        description: true,
        status: true
      }
    });
  }

  createOrder(input: CreateOrderData): Promise<OrderDto> {
    return this.prisma.order.create({
      data: {
        orderNo: input.orderNo,
        studentId: input.studentId,
        coachId: input.coachId,
        venueId: input.venueId,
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
        paymentStatus: "unpaid"
      },
      include: orderInclude
    }) as Promise<OrderDto>;
  }

  listStudentOrders(studentId: string): Promise<OrderDto[]> {
    return this.prisma.order.findMany({
      where: {
        studentId,
        deletedAt: null
      },
      include: orderInclude,
      orderBy: {
        createdAt: "desc"
      }
    }) as Promise<OrderDto[]>;
  }

  listCoachOrders(coachUserId: string): Promise<OrderDto[]> {
    return this.prisma.order.findMany({
      where: {
        deletedAt: null,
        coach: {
          userId: coachUserId
        }
      },
      include: orderInclude,
      orderBy: {
        createdAt: "desc"
      }
    }) as Promise<OrderDto[]>;
  }

  findOrderById(id: string): Promise<OrderDto | null> {
    return this.prisma.order.findFirst({
      where: {
        id,
        deletedAt: null
      },
      include: orderInclude
    }) as Promise<OrderDto | null>;
  }

  async listAdminOrders(query: AdminOrderListQuery): Promise<AdminOrderListResult> {
    const where = this.adminOrderWhere(query);
    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: orderInclude,
        orderBy: {
          createdAt: "desc"
        },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize
      }) as Promise<OrderDto[]>,
      this.prisma.order.count({
        where
      })
    ]);

    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize)
    };
  }

  findAdminOrderById(id: string): Promise<AdminOrderDetailDto | null> {
    return this.prisma.order.findFirst({
      where: {
        id,
        deletedAt: null
      },
      include: adminOrderDetailInclude
    }) as Promise<AdminOrderDetailDto | null>;
  }

  async getAdminDashboardSummary(): Promise<AdminDashboardSummaryDto> {
    const [
      registeredStudentCount,
      registeredCoachCount,
      approvedCoachCount,
      pendingCoachCount,
      activeVenueCount,
      orderStatusGroups,
      gmvAggregate,
      mockPaymentAggregate,
      coachRatingAggregate
    ] = await Promise.all([
      this.prisma.user.count({
        where: {
          role: "student",
          deletedAt: null
        }
      }),
      this.prisma.user.count({
        where: {
          role: "coach",
          deletedAt: null
        }
      }),
      this.prisma.coachProfile.count({
        where: {
          verificationStatus: "approved",
          deletedAt: null
        }
      }),
      this.prisma.coachProfile.count({
        where: {
          verificationStatus: "pending",
          deletedAt: null
        }
      }),
      this.prisma.venue.count({
        where: {
          status: "active",
          deletedAt: null
        }
      }),
      this.prisma.order.groupBy({
        by: ["status"],
        where: {
          deletedAt: null
        },
        _count: {
          _all: true
        }
      }),
      this.prisma.order.aggregate({
        where: {
          deletedAt: null,
          paymentStatus: {
            in: ["mock_paid", "partial_refunded", "refunded"]
          }
        },
        _sum: {
          totalAmount: true
        }
      }),
      this.prisma.payment.aggregate({
        where: {
          deletedAt: null,
          paymentChannel: "mock",
          status: {
            in: ["success", "refunded"]
          }
        },
        _sum: {
          amount: true
        }
      }),
      this.prisma.coachProfile.aggregate({
        where: {
          ratingCount: {
            gt: 0
          },
          deletedAt: null
        },
        _avg: {
          ratingScore: true
        }
      })
    ]);
    const orderCounts = this.orderCountsByStatus(orderStatusGroups);
    const averageCoachRating = Math.round(((coachRatingAggregate._avg.ratingScore ?? 0) / 100) * 100) / 100;

    return {
      registeredStudentCount,
      registeredCoachCount,
      approvedCoachCount,
      pendingCoachCount,
      activeVenueCount,
      totalOrderCount: orderCounts.total,
      pendingCoachConfirmOrderCount: orderCounts.pending_coach_confirm,
      pendingPaymentOrderCount: orderCounts.pending_payment,
      scheduledOrderCount: orderCounts.scheduled,
      completedOrderCount: orderCounts.completed,
      refundingOrderCount: orderCounts.refunding,
      refundedOrderCount: orderCounts.refunded,
      gmv: gmvAggregate._sum.totalAmount ?? 0,
      mockPaidAmount: mockPaymentAggregate._sum.amount ?? 0,
      averageCoachRating
    };
  }

  updateOrderStatus(id: string, status: OrderStatus): Promise<OrderDto> {
    return this.prisma.order.update({
      where: {
        id
      },
      data: {
        status
      },
      include: orderInclude
    }) as Promise<OrderDto>;
  }

  findSuccessfulPaymentByOrderId(orderId: string): Promise<PaymentDto | null> {
    return this.prisma.payment.findFirst({
      where: {
        orderId,
        status: "success",
        deletedAt: null
      },
      orderBy: {
        createdAt: "asc"
      }
    });
  }

  async mockPayOrder(orderId: string, paymentNo: string): Promise<MockPayResult> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: {
          id: orderId
        },
        include: orderInclude
      });

      if (!order) {
        throw new Error("order not found");
      }

      const existingPayment = await tx.payment.findFirst({
        where: {
          orderId,
          status: "success",
          deletedAt: null
        },
        orderBy: {
          createdAt: "asc"
        }
      });

      if (existingPayment) {
        return {
          order: order as OrderDto,
          payment: existingPayment,
          idempotent: true
        };
      }

      const payment = await tx.payment.create({
        data: {
          orderId,
          paymentNo,
          paymentChannel: "mock",
          amount: order.totalAmount,
          status: "success",
          paidAt: new Date()
        }
      });

      const updatedOrder = await tx.order.update({
        where: {
          id: orderId
        },
        data: {
          status: "scheduled",
          paymentStatus: "mock_paid"
        },
        include: orderInclude
      });

      return {
        order: updatedOrder as OrderDto,
        payment,
        idempotent: false
      };
    });
  }

  findPendingRefundByOrderId(orderId: string): Promise<RefundDto | null> {
    return this.prisma.refund.findFirst({
      where: {
        orderId,
        status: "pending",
        deletedAt: null
      },
      include: refundInclude
    }) as Promise<RefundDto | null>;
  }

  async createRefund(input: CreateRefundData): Promise<RefundDto> {
    return this.prisma.$transaction(async (tx) => {
      await tx.refund.create({
        data: {
          orderId: input.orderId,
          applicantId: input.applicantId,
          reason: input.reason,
          description: input.description,
          requestedAmount: input.requestedAmount,
          evidenceUrls: [],
          status: "pending"
        }
      });

      await tx.order.update({
        where: {
          id: input.orderId
        },
        data: {
          status: "refunding"
        }
      });

      return tx.refund.findFirstOrThrow({
        where: {
          orderId: input.orderId,
          applicantId: input.applicantId,
          status: "pending",
          deletedAt: null
        },
        orderBy: {
          createdAt: "desc"
        },
        include: refundInclude
      }) as Promise<RefundDto>;
    });
  }

  listRefunds(status?: RefundStatus): Promise<RefundDto[]> {
    return this.prisma.refund.findMany({
      where: {
        deletedAt: null,
        status
      },
      include: refundInclude,
      orderBy: {
        createdAt: "desc"
      }
    }) as Promise<RefundDto[]>;
  }

  findRefundById(id: string): Promise<RefundDto | null> {
    return this.prisma.refund.findFirst({
      where: {
        id,
        deletedAt: null
      },
      include: refundInclude
    }) as Promise<RefundDto | null>;
  }

  async completeRefund(input: CompleteRefundData): Promise<RefundDto> {
    return this.prisma.$transaction(async (tx) => {
      const refund = await tx.refund.findFirstOrThrow({
        where: {
          id: input.refundId,
          deletedAt: null
        },
        include: refundInclude
      });

      const updatedRefund = await tx.refund.update({
        where: {
          id: input.refundId
        },
        data: {
          approvedAmount: input.approvedAmount,
          status: "completed",
          adminId: input.adminId,
          adminRemark: input.adminRemark
        },
        include: refundInclude
      });

      const updatedOrder = await tx.order.update({
        where: {
          id: refund.orderId
        },
        data: {
          status: input.orderStatus,
          paymentStatus: input.paymentStatus
        },
        include: orderInclude
      });

      if (input.paymentStatus === "refunded") {
        await tx.payment.updateMany({
          where: {
            orderId: refund.orderId,
            status: "success",
            deletedAt: null
          },
          data: {
            status: "refunded"
          }
        });
      }

      await tx.adminLog.create({
        data: {
          adminId: input.adminId,
          actionType: input.actionType,
          targetType: "refund",
          targetId: input.refundId,
          beforeData: this.refundSnapshot(refund as RefundDto),
          afterData: this.refundSnapshot({
            ...(updatedRefund as RefundDto),
            order: updatedOrder as OrderDto
          }),
          remark: input.adminRemark
        }
      });

      return {
        ...(updatedRefund as RefundDto),
        order: updatedOrder as OrderDto
      };
    });
  }

  async rejectRefund(input: RejectRefundData): Promise<RefundDto> {
    return this.prisma.$transaction(async (tx) => {
      const refund = await tx.refund.findFirstOrThrow({
        where: {
          id: input.refundId,
          deletedAt: null
        },
        include: refundInclude
      });

      const updatedRefund = await tx.refund.update({
        where: {
          id: input.refundId
        },
        data: {
          status: "rejected",
          adminId: input.adminId,
          adminRemark: input.adminRemark
        },
        include: refundInclude
      });

      const updatedOrder = await tx.order.update({
        where: {
          id: refund.orderId
        },
        data: {
          status: "scheduled"
        },
        include: orderInclude
      });

      await tx.adminLog.create({
        data: {
          adminId: input.adminId,
          actionType: "refund_rejected",
          targetType: "refund",
          targetId: input.refundId,
          beforeData: this.refundSnapshot(refund as RefundDto),
          afterData: this.refundSnapshot({
            ...(updatedRefund as RefundDto),
            order: updatedOrder as OrderDto
          }),
          remark: input.adminRemark
        }
      });

      return {
        ...(updatedRefund as RefundDto),
        order: updatedOrder as OrderDto
      };
    });
  }

  private refundSnapshot(refund: RefundDto) {
    return {
      status: refund.status,
      requestedAmount: refund.requestedAmount,
      approvedAmount: refund.approvedAmount,
      adminRemark: refund.adminRemark,
      orderStatus: refund.order.status,
      paymentStatus: refund.order.paymentStatus
    };
  }

  findReviewByOrderId(orderId: string): Promise<ReviewDto | null> {
    return this.prisma.review.findFirst({
      where: {
        orderId,
        deletedAt: null
      },
      include: reviewInclude
    }) as Promise<ReviewDto | null>;
  }

  async createReview(input: CreateReviewData): Promise<ReviewDto> {
    return this.prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          orderId: input.orderId,
          studentId: input.studentId,
          coachId: input.coachId,
          rating: input.rating,
          professionalismScore: input.professionalismScore,
          communicationScore: input.communicationScore,
          punctualityScore: input.punctualityScore,
          content: input.content,
          images: []
        },
        include: reviewInclude
      });

      const aggregate = await tx.review.aggregate({
        where: {
          coachId: input.coachId,
          deletedAt: null
        },
        _avg: {
          rating: true
        },
        _count: {
          id: true
        }
      });

      await tx.coachProfile.update({
        where: {
          id: input.coachId
        },
        data: {
          ratingScore: Math.round((aggregate._avg.rating ?? 0) * 100),
          ratingCount: aggregate._count.id
        }
      });

      return review as ReviewDto;
    });
  }

  listCoachReviews(coachId: string): Promise<ReviewDto[]> {
    return this.prisma.review.findMany({
      where: {
        coachId,
        deletedAt: null
      },
      include: reviewInclude,
      orderBy: {
        createdAt: "desc"
      }
    }) as Promise<ReviewDto[]>;
  }

  private adminOrderWhere(query: AdminOrderListQuery): Prisma.OrderWhereInput {
    const where: Prisma.OrderWhereInput = {
      deletedAt: null
    };

    if (query.status) {
      where.status = query.status;
    }

    if (query.paymentStatus) {
      where.paymentStatus = query.paymentStatus;
    }

    if (query.dateFrom || query.dateTo) {
      where.createdAt = {
        gte: query.dateFrom,
        lte: query.dateTo
      };
    }

    if (query.keyword) {
      where.OR = this.adminOrderKeywordWhere(query.keyword);
    }

    return where;
  }

  private adminOrderKeywordWhere(keyword: string): Prisma.OrderWhereInput[] {
    const textFilter = {
      contains: keyword,
      mode: "insensitive" as const
    };

    return [
      {
        orderNo: textFilter
      },
      {
        student: {
          phone: {
            contains: keyword
          }
        }
      },
      {
        student: {
          nickname: textFilter
        }
      },
      {
        coach: {
          realName: textFilter
        }
      },
      {
        coach: {
          displayName: textFilter
        }
      },
      {
        venue: {
          name: textFilter
        }
      }
    ];
  }

  private orderCountsByStatus(groups: Array<{ status: OrderStatus; _count: { _all: number } }>) {
    const counts: Record<OrderStatus, number> = {
      pending_coach_confirm: 0,
      pending_payment: 0,
      scheduled: 0,
      completed: 0,
      cancelled: 0,
      refunding: 0,
      refunded: 0,
      dispute: 0
    };

    for (const group of groups) {
      counts[group.status] = group._count._all;
    }

    return {
      ...counts,
      total: groups.reduce((sum, group) => sum + group._count._all, 0)
    };
  }
}
