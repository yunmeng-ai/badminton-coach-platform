import type {
  CertificationStatus,
  CertificationType,
  CoachLevel,
  CoachStatus,
  CoachVenueStatus,
  CoachVerificationStatus,
  CourseType,
  PricingStatus,
  SportType,
  UserRole,
  UserStatus,
  VenueStatus
} from "@mengbi/database";

export const COACHES_REPOSITORY = Symbol("COACHES_REPOSITORY");

export type CoachApplicationUserDto = {
  id: string;
  phone: string;
  role: UserRole;
  nickname: string | null;
  avatarUrl: string | null;
  status: UserStatus;
};

export type CoachCertificationDto = {
  id: string;
  coachId: string;
  certType: CertificationType;
  title: string;
  description: string | null;
  fileUrl: string;
  status: CertificationStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type CoachApplicationDto = {
  id: string;
  userId: string;
  user: CoachApplicationUserDto;
  realName: string | null;
  displayName: string;
  city: string;
  bio: string | null;
  teachingYears: number;
  sportType: SportType;
  skillTags: string[];
  level: CoachLevel;
  verificationStatus: CoachVerificationStatus;
  verificationRemark: string | null;
  ratingScore: number;
  ratingCount: number;
  status: CoachStatus;
  certifications: CoachCertificationDto[];
  createdAt: Date;
  updatedAt: Date;
};

export type VenueSummaryDto = {
  id: string;
  name: string;
  city: string;
  district: string | null;
  address: string;
  openingHours: string | null;
  priceReference: string | null;
  status: VenueStatus;
};

export type CoachVenueDto = {
  id: string;
  coachId: string;
  venueId: string;
  venue: VenueSummaryDto;
  customPrice: number | null;
  includeVenueFee: boolean;
  venueFeeDescription: string | null;
  isRecommended: boolean;
  status: CoachVenueStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type CoachPricingDto = {
  id: string;
  coachId: string;
  courseType: CourseType;
  durationMinutes: number;
  price: number;
  includeVenueFee: boolean;
  description: string | null;
  status: PricingStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type PublicCoachDto = CoachApplicationDto & {
  venues: CoachVenueDto[];
  pricing: CoachPricingDto[];
};

export type CoachApplicationListQuery = {
  status?: CoachVerificationStatus;
  keyword?: string;
  page?: string;
  pageSize?: string;
};

export type CoachApplicationListOptions = {
  status?: CoachVerificationStatus;
  keyword?: string;
};

export type PublicCoachListQuery = {
  city?: string;
  district?: string;
  keyword?: string;
  page?: string;
  pageSize?: string;
};

export type PublicCoachListOptions = {
  city?: string;
  district?: string;
  keyword?: string;
};

export type CoachApplicationBaseInput = {
  realName: string;
  displayName: string;
  city: string;
  teachingYears: number;
  bio: string | null;
  skillTags: string[];
};

export type CoachCertificationInput = {
  certType: CertificationType;
  title: string;
  description: string;
  fileUrl: string;
};

export type SubmitCoachApplicationData = CoachApplicationBaseInput & {
  certifications: CoachCertificationInput[];
};

export type UpdateCoachProfileData = Partial<CoachApplicationBaseInput>;

export type CoachReviewUpdateData = {
  verificationStatus: CoachVerificationStatus;
  verificationRemark: string | null;
  level?: CoachLevel;
  status: CoachStatus;
};

export type AdminLogInput = {
  adminId: string;
  actionType: string;
  targetType: string;
  targetId: string;
  beforeData: Record<string, string | null>;
  afterData: Record<string, string | null>;
  remark: string | null;
};

export type CoachVenueCreateData = {
  venueId: string;
  includeVenueFee: boolean;
  venueFeeDescription: string | null;
  isRecommended: boolean;
  status: CoachVenueStatus;
};

export type CoachVenueUpdateData = Partial<CoachVenueCreateData>;

export type CoachPricingCreateData = {
  courseType: CourseType;
  durationMinutes: number;
  price: number;
  includeVenueFee: boolean;
  description: string | null;
  status: PricingStatus;
};

export type CoachPricingUpdateData = Partial<CoachPricingCreateData>;

export type CoachesRepository = {
  findApplicationByUserId(userId: string): Promise<CoachApplicationDto | null>;
  findApplicationById(id: string): Promise<CoachApplicationDto | null>;
  listApplications(options: CoachApplicationListOptions): Promise<CoachApplicationDto[]>;
  submitApplication(userId: string, input: SubmitCoachApplicationData): Promise<CoachApplicationDto>;
  updateProfile(userId: string, input: UpdateCoachProfileData): Promise<CoachApplicationDto>;
  updateReviewStatus(id: string, input: CoachReviewUpdateData): Promise<CoachApplicationDto>;
  createAdminLog(input: AdminLogInput): Promise<void>;
  findVenueById(id: string): Promise<VenueSummaryDto | null>;
  listCoachVenues(coachId: string): Promise<CoachVenueDto[]>;
  findCoachVenueById(id: string): Promise<CoachVenueDto | null>;
  createCoachVenue(coachId: string, input: CoachVenueCreateData): Promise<CoachVenueDto>;
  updateCoachVenue(coachId: string, id: string, input: CoachVenueUpdateData): Promise<CoachVenueDto | null>;
  deactivateCoachVenue(coachId: string, id: string): Promise<CoachVenueDto | null>;
  listCoachPricing(coachId: string): Promise<CoachPricingDto[]>;
  findCoachPricingById(id: string): Promise<CoachPricingDto | null>;
  createCoachPricing(coachId: string, input: CoachPricingCreateData): Promise<CoachPricingDto>;
  updateCoachPricing(coachId: string, id: string, input: CoachPricingUpdateData): Promise<CoachPricingDto | null>;
  deactivateCoachPricing(coachId: string, id: string): Promise<CoachPricingDto | null>;
  refreshCoachPublishStatus(coachId: string): Promise<void>;
  listPublicCoaches(options: PublicCoachListOptions): Promise<PublicCoachDto[]>;
  findPublicCoachById(id: string): Promise<PublicCoachDto | null>;
  listPublicCoachesByVenueId(venueId: string): Promise<PublicCoachDto[]>;
};
