import { Inject, Injectable } from "@nestjs/common";
import type { Prisma } from "@mengbi/database";
import { PrismaService } from "../database/prisma.service";
import type {
  AdminLogInput,
  CoachApplicationDto,
  CoachApplicationListOptions,
  CoachPricingCreateData,
  CoachPricingDto,
  CoachPricingUpdateData,
  CoachVenueCreateData,
  CoachVenueDto,
  CoachVenueUpdateData,
  CoachesRepository,
  CoachReviewUpdateData,
  PublicCoachDto,
  PublicCoachListOptions,
  SubmitCoachApplicationData,
  UpdateCoachProfileData,
  VenueSummaryDto
} from "./coaches.repository";

const coachApplicationInclude = {
  user: {
    select: {
      id: true,
      phone: true,
      role: true,
      nickname: true,
      avatarUrl: true,
      status: true
    }
  },
  certifications: {
    where: {
      deletedAt: null
    },
    orderBy: {
      createdAt: "asc"
    }
  }
} satisfies Prisma.CoachProfileInclude;

const coachVenueInclude = {
  venue: {
    select: {
      id: true,
      name: true,
      city: true,
      district: true,
      address: true,
      openingHours: true,
      priceReference: true,
      status: true
    }
  }
} satisfies Prisma.CoachVenueInclude;

const coachPricingOrderBy = [{ durationMinutes: "asc" }, { price: "asc" }] satisfies Prisma.CoachPricingOrderByWithRelationInput[];

const publicCoachInclude = {
  ...coachApplicationInclude,
  venues: {
    where: {
      deletedAt: null,
      status: "active",
      venue: {
        deletedAt: null,
        status: "active"
      }
    },
    include: coachVenueInclude,
    orderBy: [{ isRecommended: "desc" }, { createdAt: "asc" }]
  },
  pricing: {
    where: {
      deletedAt: null,
      status: "active"
    },
    orderBy: coachPricingOrderBy
  }
} satisfies Prisma.CoachProfileInclude;

@Injectable()
export class PrismaCoachesRepository implements CoachesRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findApplicationByUserId(userId: string): Promise<CoachApplicationDto | null> {
    return this.prisma.coachProfile.findUnique({
      where: { userId },
      include: coachApplicationInclude
    });
  }

  findApplicationById(id: string): Promise<CoachApplicationDto | null> {
    return this.prisma.coachProfile.findUnique({
      where: { id },
      include: coachApplicationInclude
    });
  }

  listApplications(options: CoachApplicationListOptions): Promise<CoachApplicationDto[]> {
    return this.prisma.coachProfile.findMany({
      where: this.buildWhere(options),
      include: coachApplicationInclude,
      orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }]
    });
  }

  async submitApplication(userId: string, input: SubmitCoachApplicationData): Promise<CoachApplicationDto> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.coachProfile.findUnique({
        where: { userId },
        select: { id: true }
      });

      const profile = existing
        ? await tx.coachProfile.update({
            where: { userId },
            data: {
              realName: input.realName,
              displayName: input.displayName,
              city: input.city,
              teachingYears: input.teachingYears,
              bio: input.bio,
              skillTags: input.skillTags,
              verificationStatus: "pending",
              verificationRemark: null,
              status: "draft"
            },
            select: { id: true }
          })
        : await tx.coachProfile.create({
            data: {
              userId,
              realName: input.realName,
              displayName: input.displayName,
              city: input.city,
              teachingYears: input.teachingYears,
              bio: input.bio,
              skillTags: input.skillTags,
              verificationStatus: "pending",
              verificationRemark: null,
              status: "draft"
            },
            select: { id: true }
          });

      await tx.coachCertification.updateMany({
        where: {
          coachId: profile.id,
          deletedAt: null
        },
        data: {
          deletedAt: new Date()
        }
      });

      await tx.coachCertification.createMany({
        data: input.certifications.map((certification) => ({
          coachId: profile.id,
          certType: certification.certType,
          title: certification.title,
          description: certification.description,
          fileUrl: certification.fileUrl,
          status: "pending"
        }))
      });

      const application = await tx.coachProfile.findUnique({
        where: { id: profile.id },
        include: coachApplicationInclude
      });

      if (!application) {
        throw new Error("coach application not found after submit");
      }

      return application;
    });
  }

  async updateProfile(userId: string, input: UpdateCoachProfileData): Promise<CoachApplicationDto> {
    const application = await this.prisma.coachProfile.update({
      where: { userId },
      data: input,
      include: coachApplicationInclude
    });

    return application;
  }

  updateReviewStatus(id: string, input: CoachReviewUpdateData): Promise<CoachApplicationDto> {
    return this.prisma.coachProfile.update({
      where: { id },
      data: input,
      include: coachApplicationInclude
    });
  }

  async createAdminLog(input: AdminLogInput): Promise<void> {
    await this.prisma.adminLog.create({
      data: {
        adminId: input.adminId,
        actionType: input.actionType,
        targetType: input.targetType,
        targetId: input.targetId,
        beforeData: input.beforeData,
        afterData: input.afterData,
        remark: input.remark
      }
    });
  }

  findVenueById(id: string): Promise<VenueSummaryDto | null> {
    return this.prisma.venue.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        city: true,
        district: true,
        address: true,
        openingHours: true,
        priceReference: true,
        status: true
      }
    });
  }

  listCoachVenues(coachId: string): Promise<CoachVenueDto[]> {
    return this.prisma.coachVenue.findMany({
      where: {
        coachId,
        deletedAt: null
      },
      include: coachVenueInclude,
      orderBy: [{ isRecommended: "desc" }, { createdAt: "desc" }]
    });
  }

  findCoachVenueById(id: string): Promise<CoachVenueDto | null> {
    return this.prisma.coachVenue.findUnique({
      where: { id },
      include: coachVenueInclude
    });
  }

  createCoachVenue(coachId: string, input: CoachVenueCreateData): Promise<CoachVenueDto> {
    return this.prisma.coachVenue.upsert({
      where: {
        coachId_venueId: {
          coachId,
          venueId: input.venueId
        }
      },
      update: {
        includeVenueFee: input.includeVenueFee,
        venueFeeDescription: input.venueFeeDescription,
        isRecommended: input.isRecommended,
        status: input.status,
        deletedAt: null
      },
      create: {
        coachId,
        venueId: input.venueId,
        includeVenueFee: input.includeVenueFee,
        venueFeeDescription: input.venueFeeDescription,
        isRecommended: input.isRecommended,
        status: input.status
      },
      include: coachVenueInclude
    });
  }

  async updateCoachVenue(coachId: string, id: string, input: CoachVenueUpdateData): Promise<CoachVenueDto | null> {
    const existing = await this.prisma.coachVenue.findFirst({
      where: {
        id,
        coachId,
        deletedAt: null
      },
      select: { id: true }
    });

    if (!existing) {
      return null;
    }

    return this.prisma.coachVenue.update({
      where: { id },
      data: input,
      include: coachVenueInclude
    });
  }

  deactivateCoachVenue(coachId: string, id: string): Promise<CoachVenueDto | null> {
    return this.updateCoachVenue(coachId, id, {
      status: "inactive"
    });
  }

  listCoachPricing(coachId: string): Promise<CoachPricingDto[]> {
    return this.prisma.coachPricing.findMany({
      where: {
        coachId,
        deletedAt: null
      },
      orderBy: coachPricingOrderBy
    });
  }

  findCoachPricingById(id: string): Promise<CoachPricingDto | null> {
    return this.prisma.coachPricing.findUnique({
      where: { id }
    });
  }

  createCoachPricing(coachId: string, input: CoachPricingCreateData): Promise<CoachPricingDto> {
    return this.prisma.coachPricing.create({
      data: {
        coachId,
        courseType: input.courseType,
        durationMinutes: input.durationMinutes,
        price: input.price,
        includeVenueFee: input.includeVenueFee,
        description: input.description,
        status: input.status
      }
    });
  }

  async updateCoachPricing(coachId: string, id: string, input: CoachPricingUpdateData): Promise<CoachPricingDto | null> {
    const existing = await this.prisma.coachPricing.findFirst({
      where: {
        id,
        coachId,
        deletedAt: null
      },
      select: { id: true }
    });

    if (!existing) {
      return null;
    }

    return this.prisma.coachPricing.update({
      where: { id },
      data: input
    });
  }

  deactivateCoachPricing(coachId: string, id: string): Promise<CoachPricingDto | null> {
    return this.updateCoachPricing(coachId, id, {
      status: "inactive"
    });
  }

  async refreshCoachPublishStatus(coachId: string): Promise<void> {
    const profile = await this.prisma.coachProfile.findUnique({
      where: { id: coachId },
      select: {
        verificationStatus: true,
        status: true
      }
    });

    if (!profile || profile.verificationStatus !== "approved" || profile.status === "suspended") {
      return;
    }

    const [activeVenueCount, activePricingCount] = await Promise.all([
      this.prisma.coachVenue.count({
        where: {
          coachId,
          deletedAt: null,
          status: "active",
          venue: {
            deletedAt: null,
            status: "active"
          }
        }
      }),
      this.prisma.coachPricing.count({
        where: {
          coachId,
          deletedAt: null,
          status: "active"
        }
      })
    ]);

    await this.prisma.coachProfile.update({
      where: { id: coachId },
      data: {
        status: activeVenueCount > 0 && activePricingCount > 0 ? "online" : "offline"
      }
    });
  }

  listPublicCoaches(options: PublicCoachListOptions): Promise<PublicCoachDto[]> {
    return this.prisma.coachProfile.findMany({
      where: this.buildPublicCoachWhere(options),
      include: publicCoachInclude,
      orderBy: [{ level: "desc" }, { updatedAt: "desc" }]
    });
  }

  findPublicCoachById(id: string): Promise<PublicCoachDto | null> {
    return this.prisma.coachProfile.findFirst({
      where: {
        id,
        ...this.buildPublicCoachWhere({})
      },
      include: publicCoachInclude
    });
  }

  listPublicCoachesByVenueId(venueId: string): Promise<PublicCoachDto[]> {
    return this.prisma.coachProfile.findMany({
      where: this.buildPublicCoachWhere({ venueId }),
      include: publicCoachInclude,
      orderBy: [{ level: "desc" }, { updatedAt: "desc" }]
    });
  }

  private buildWhere(options: CoachApplicationListOptions): Prisma.CoachProfileWhereInput {
    const where: Prisma.CoachProfileWhereInput = {
      deletedAt: null
    };

    if (options.status) {
      where.verificationStatus = options.status;
    }

    if (options.keyword) {
      where.OR = [
        { realName: { contains: options.keyword, mode: "insensitive" } },
        { displayName: { contains: options.keyword, mode: "insensitive" } },
        { city: { contains: options.keyword, mode: "insensitive" } },
        { user: { phone: { contains: options.keyword } } }
      ];
    }

    return where;
  }

  private buildPublicCoachWhere(options: PublicCoachListOptions & { venueId?: string }): Prisma.CoachProfileWhereInput {
    const venue: Prisma.VenueWhereInput = {
      deletedAt: null,
      status: "active"
    };

    if (options.city) {
      venue.city = options.city;
    }

    if (options.district) {
      venue.district = options.district;
    }

    const coachVenue: Prisma.CoachVenueWhereInput = {
      deletedAt: null,
      status: "active",
      venue
    };

    if (options.venueId) {
      coachVenue.venueId = options.venueId;
    }

    const where: Prisma.CoachProfileWhereInput = {
      deletedAt: null,
      verificationStatus: "approved",
      status: "online",
      venues: {
        some: coachVenue
      },
      pricing: {
        some: {
          deletedAt: null,
          status: "active"
        }
      }
    };

    if (options.keyword) {
      where.OR = [
        { displayName: { contains: options.keyword, mode: "insensitive" } },
        { bio: { contains: options.keyword, mode: "insensitive" } },
        { city: { contains: options.keyword, mode: "insensitive" } },
        { user: { phone: { contains: options.keyword } } }
      ];
    }

    return where;
  }
}
