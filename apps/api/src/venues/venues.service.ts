import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { VENUES_REPOSITORY, type CreateVenueInput, type ListVenueQuery, type RequiredVenueCreateInput, type UpdateVenueInput, type VenueDto, type VenuesRepository, type VenueWithDistance } from "./venues.repository";

type ParsedListQuery = {
  city?: string;
  district?: string;
  keyword?: string;
  latitude?: number;
  longitude?: number;
  page: number;
  pageSize: number;
};

@Injectable()
export class VenuesService {
  constructor(@Inject(VENUES_REPOSITORY) private readonly venuesRepository: VenuesRepository) {}

  async listPublic(query: ListVenueQuery) {
    const parsed = this.parseListQuery(query);
    const venues = await this.venuesRepository.list({
      city: parsed.city,
      district: parsed.district,
      keyword: parsed.keyword,
      activeOnly: true
    });

    return this.toPagedResult(venues, parsed);
  }

  async listAdmin(query: ListVenueQuery) {
    const parsed = this.parseListQuery(query);
    const venues = await this.venuesRepository.list({
      city: parsed.city,
      district: parsed.district,
      keyword: parsed.keyword,
      activeOnly: false
    });

    return this.toPagedResult(venues, parsed);
  }

  async getPublicById(id: string) {
    const venue = await this.venuesRepository.findById(id);

    if (!venue || venue.status !== "active") {
      throw new NotFoundException("场地不存在或已下架");
    }

    return venue;
  }

  async create(input: CreateVenueInput) {
    return this.venuesRepository.create(this.normalizeCreateInput(input));
  }

  async update(id: string, input: UpdateVenueInput) {
    await this.ensureExists(id);
    return this.venuesRepository.update(id, this.normalizeUpdateInput(input));
  }

  async inactivate(id: string) {
    await this.ensureExists(id);
    return this.venuesRepository.update(id, {
      status: "inactive"
    });
  }

  private async ensureExists(id: string) {
    const venue = await this.venuesRepository.findById(id);

    if (!venue) {
      throw new NotFoundException("场地不存在");
    }

    return venue;
  }

  private normalizeCreateInput(input: CreateVenueInput): RequiredVenueCreateInput {
    const name = this.requiredString(input.name, "场地名称不能为空");
    const address = this.requiredString(input.address, "场地地址不能为空");

    return {
      name,
      city: input.city?.trim() || "深圳",
      district: input.district?.trim() || null,
      address,
      latitude: this.optionalNumber(input.latitude, "纬度格式不正确"),
      longitude: this.optionalNumber(input.longitude, "经度格式不正确"),
      phone: input.phone?.trim() || null,
      openingHours: input.openingHours?.trim() || null,
      priceReference: input.priceReference?.trim() || null,
      description: input.description?.trim() || null,
      images: Array.isArray(input.images) ? input.images : [],
      status: input.status ?? "active"
    };
  }

  private normalizeUpdateInput(input: UpdateVenueInput) {
    const data: UpdateVenueInput = {};

    if (input.name !== undefined) {
      data.name = this.requiredString(input.name, "场地名称不能为空");
    }

    if (input.city !== undefined) {
      data.city = input.city.trim() || "深圳";
    }

    if (input.district !== undefined) {
      data.district = input.district?.trim() || null;
    }

    if (input.address !== undefined) {
      data.address = this.requiredString(input.address, "场地地址不能为空");
    }

    if (input.latitude !== undefined) {
      data.latitude = this.optionalNumber(input.latitude, "纬度格式不正确");
    }

    if (input.longitude !== undefined) {
      data.longitude = this.optionalNumber(input.longitude, "经度格式不正确");
    }

    if (input.phone !== undefined) {
      data.phone = input.phone?.trim() || null;
    }

    if (input.openingHours !== undefined) {
      data.openingHours = input.openingHours?.trim() || null;
    }

    if (input.priceReference !== undefined) {
      data.priceReference = input.priceReference?.trim() || null;
    }

    if (input.description !== undefined) {
      data.description = input.description?.trim() || null;
    }

    if (input.images !== undefined) {
      data.images = Array.isArray(input.images) ? input.images : [];
    }

    if (input.status !== undefined) {
      data.status = input.status;
    }

    return data;
  }

  private parseListQuery(query: ListVenueQuery): ParsedListQuery {
    return {
      city: query.city?.trim() || undefined,
      district: query.district?.trim() || undefined,
      keyword: query.keyword?.trim() || undefined,
      latitude: this.optionalQueryNumber(query.latitude, "latitude"),
      longitude: this.optionalQueryNumber(query.longitude, "longitude"),
      page: this.positiveInteger(query.page, 1),
      pageSize: Math.min(this.positiveInteger(query.pageSize, 20), 100)
    };
  }

  private toPagedResult(venues: VenueDto[], query: ParsedListQuery) {
    const sorted = this.withDistance(venues, query);
    const total = sorted.length;
    const start = (query.page - 1) * query.pageSize;
    const items = sorted.slice(start, start + query.pageSize);

    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize
    };
  }

  private withDistance(venues: VenueDto[], query: ParsedListQuery): VenueWithDistance[] {
    if (query.latitude === undefined || query.longitude === undefined) {
      return venues;
    }

    return venues
      .map((venue) => ({
        ...venue,
        distanceMeters:
          venue.latitude === null || venue.longitude === null
            ? undefined
            : Math.round(this.distanceMeters(query.latitude as number, query.longitude as number, venue.latitude, venue.longitude))
      }))
      .sort((a, b) => (a.distanceMeters ?? Number.MAX_SAFE_INTEGER) - (b.distanceMeters ?? Number.MAX_SAFE_INTEGER));
  }

  private distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
    const radius = 6371000;
    const toRad = (value: number) => (value * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private requiredString(value: string | undefined, message: string) {
    const normalized = value?.trim();

    if (!normalized) {
      throw new BadRequestException(message);
    }

    return normalized;
  }

  private optionalNumber(value: number | null | undefined, message: string) {
    if (value === null || value === undefined) {
      return null;
    }

    const numberValue = Number(value);

    if (!Number.isFinite(numberValue)) {
      throw new BadRequestException(message);
    }

    return numberValue;
  }

  private optionalQueryNumber(value: string | undefined, field: string) {
    if (!value) {
      return undefined;
    }

    const parsed = Number(value);

    if (!Number.isFinite(parsed)) {
      throw new BadRequestException(`${field} 格式不正确`);
    }

    return parsed;
  }

  private positiveInteger(value: string | undefined, fallback: number) {
    const parsed = Number(value);

    if (!Number.isInteger(parsed) || parsed <= 0) {
      return fallback;
    }

    return parsed;
  }
}

