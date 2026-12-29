import type { VenueStatus } from "@mengbi/database";

export const VENUES_REPOSITORY = Symbol("VENUES_REPOSITORY");

export type VenueDto = {
  id: string;
  name: string;
  city: string;
  district: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  openingHours: string | null;
  priceReference: string | null;
  description: string | null;
  images: string[];
  status: VenueStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type VenueWithDistance = VenueDto & {
  distanceMeters?: number;
};

export type ListVenueQuery = {
  city?: string;
  district?: string;
  keyword?: string;
  latitude?: string;
  longitude?: string;
  page?: string;
  pageSize?: string;
};

export type VenueListOptions = {
  city?: string;
  district?: string;
  keyword?: string;
  activeOnly: boolean;
};

export type CreateVenueInput = {
  name?: string;
  city?: string;
  district?: string | null;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  openingHours?: string | null;
  priceReference?: string | null;
  description?: string | null;
  images?: string[];
  status?: VenueStatus;
};

export type UpdateVenueInput = Partial<CreateVenueInput>;

export type VenuesRepository = {
  list(options: VenueListOptions): Promise<VenueDto[]>;
  findById(id: string): Promise<VenueDto | null>;
  create(input: RequiredVenueCreateInput): Promise<VenueDto>;
  update(id: string, input: VenueUpdateData): Promise<VenueDto>;
};

export type RequiredVenueCreateInput = {
  name: string;
  city: string;
  district: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  openingHours: string | null;
  priceReference: string | null;
  description: string | null;
  images: string[];
  status: VenueStatus;
};

export type VenueUpdateData = Partial<RequiredVenueCreateInput> & {
  status?: VenueStatus;
};

