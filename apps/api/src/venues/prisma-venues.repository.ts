import { Inject, Injectable } from "@nestjs/common";
import type { Prisma } from "@mengbi/database";
import { PrismaService } from "../database/prisma.service";
import type {
  RequiredVenueCreateInput,
  VenueDto,
  VenueListOptions,
  VenuesRepository,
  VenueUpdateData
} from "./venues.repository";

@Injectable()
export class PrismaVenuesRepository implements VenuesRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  list(options: VenueListOptions): Promise<VenueDto[]> {
    return this.prisma.venue.findMany({
      where: this.buildWhere(options),
      orderBy: [{ city: "asc" }, { district: "asc" }, { name: "asc" }]
    });
  }

  findById(id: string): Promise<VenueDto | null> {
    return this.prisma.venue.findUnique({
      where: { id }
    });
  }

  create(input: RequiredVenueCreateInput): Promise<VenueDto> {
    return this.prisma.venue.create({
      data: input
    });
  }

  update(id: string, input: VenueUpdateData): Promise<VenueDto> {
    return this.prisma.venue.update({
      where: { id },
      data: input
    });
  }

  private buildWhere(options: VenueListOptions): Prisma.VenueWhereInput {
    const where: Prisma.VenueWhereInput = {
      deletedAt: null
    };

    if (options.activeOnly) {
      where.status = "active";
    }

    if (options.city) {
      where.city = options.city;
    }

    if (options.district) {
      where.district = options.district;
    }

    if (options.keyword) {
      where.OR = [
        { name: { contains: options.keyword, mode: "insensitive" } },
        { address: { contains: options.keyword, mode: "insensitive" } },
        { district: { contains: options.keyword, mode: "insensitive" } }
      ];
    }

    return where;
  }
}
