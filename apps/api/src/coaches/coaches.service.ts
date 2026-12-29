import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { CoachLevel, CoachVerificationStatus, CoachVenueStatus, CourseType, PricingStatus } from "@mengbi/database";
import type { AuthUser } from "../users/users.repository";
import {
  COACHES_REPOSITORY,
  type CoachApplicationBaseInput,
  type CoachApplicationDto,
  type CoachApplicationListQuery,
  type CoachPricingCreateData,
  type CoachPricingUpdateData,
  type CoachVenueCreateData,
  type CoachVenueUpdateData,
  type CoachesRepository,
  type CoachReviewUpdateData,
  type PublicCoachListQuery,
  type SubmitCoachApplicationData,
  type UpdateCoachProfileData
} from "./coaches.repository";

type ParsedListQuery = {
  status?: CoachVerificationStatus;
  keyword?: string;
  page: number;
  pageSize: number;
};

type ParsedPublicCoachListQuery = {
  city?: string;
  district?: string;
  keyword?: string;
  page: number;
  pageSize: number;
};

export type SubmitCoachApplicationInput = {
  realName?: string;
  displayName?: string;
  city?: string;
  teachingYears?: number | string;
  bio?: string | null;
  skillTags?: string[];
  certificateDescription?: string | null;
  certificateFileUrl?: string | null;
  awardDescription?: string | null;
  awardFileUrl?: string | null;
  experienceDescription?: string | null;
  experienceFileUrl?: string | null;
};

export type UpdateCoachProfileInput = {
  realName?: string;
  displayName?: string;
  city?: string;
  teachingYears?: number | string;
  bio?: string | null;
  skillTags?: string[];
};

export type ApproveCoachApplicationInput = {
  level?: CoachLevel;
  remark?: string | null;
};

export type RejectCoachApplicationInput = {
  reason?: string;
};

export type RequestMoreInfoInput = {
  reason?: string;
};

export type CreateCoachVenueInput = {
  venueId?: string;
  includeVenueFee?: boolean;
  venueFeeDescription?: string | null;
  isRecommended?: boolean;
  status?: CoachVenueStatus;
};

export type UpdateCoachVenueInput = {
  includeVenueFee?: boolean;
  venueFeeDescription?: string | null;
  isRecommended?: boolean;
  status?: CoachVenueStatus;
};

export type CreateCoachPricingInput = {
  courseType?: CourseType;
  durationMinutes?: number | string;
  price?: number | string;
  includeVenueFee?: boolean;
  description?: string | null;
  status?: PricingStatus;
};

export type UpdateCoachPricingInput = Partial<CreateCoachPricingInput>;

const verificationStatuses: CoachVerificationStatus[] = ["pending", "approved", "rejected", "need_more_info"];
const coachLevels: CoachLevel[] = ["L1", "L2", "L3", "L4", "L5"];
const coachVenueStatuses: CoachVenueStatus[] = ["active", "inactive"];
const pricingStatuses: PricingStatus[] = ["active", "inactive"];
const courseTypes: CourseType[] = ["private_1v1"];

@Injectable()
export class CoachesService {
  constructor(@Inject(COACHES_REPOSITORY) private readonly coachesRepository: CoachesRepository) {}

  async submitApplication(user: AuthUser, input: SubmitCoachApplicationInput) {
    const normalized = this.normalizeApplicationInput(input);
    return this.coachesRepository.submitApplication(user.id, normalized);
  }

  async getOwnApplication(user: AuthUser) {
    return this.coachesRepository.findApplicationByUserId(user.id);
  }

  async updateOwnProfile(user: AuthUser, input: UpdateCoachProfileInput) {
    const existing = await this.coachesRepository.findApplicationByUserId(user.id);

    if (!existing) {
      throw new NotFoundException("请先提交教练入驻申请");
    }

    return this.coachesRepository.updateProfile(user.id, this.normalizeProfileUpdateInput(input));
  }

  async listApplications(query: CoachApplicationListQuery) {
    const parsed = this.parseListQuery(query);
    const applications = await this.coachesRepository.listApplications({
      status: parsed.status,
      keyword: parsed.keyword
    });

    const total = applications.length;
    const start = (parsed.page - 1) * parsed.pageSize;

    return {
      items: applications.slice(start, start + parsed.pageSize),
      total,
      page: parsed.page,
      pageSize: parsed.pageSize
    };
  }

  async getApplicationDetail(id: string) {
    return this.ensureApplication(id);
  }

  async approveApplication(id: string, admin: AuthUser, input: ApproveCoachApplicationInput) {
    const application = await this.ensureApplication(id);
    const level = this.optionalCoachLevel(input.level) ?? "L1";
    const update: CoachReviewUpdateData = {
      verificationStatus: "approved",
      verificationRemark: input.remark?.trim() || null,
      level,
      status: "offline"
    };

    const updated = await this.coachesRepository.updateReviewStatus(id, update);
    await this.writeReviewLog(admin.id, "coach_application_approved", application, updated, input.remark?.trim() || null);
    return updated;
  }

  async rejectApplication(id: string, admin: AuthUser, input: RejectCoachApplicationInput) {
    const reason = this.requiredString(input.reason, "驳回原因不能为空");
    const application = await this.ensureApplication(id);
    const update: CoachReviewUpdateData = {
      verificationStatus: "rejected",
      verificationRemark: reason,
      status: "draft"
    };

    const updated = await this.coachesRepository.updateReviewStatus(id, update);
    await this.writeReviewLog(admin.id, "coach_application_rejected", application, updated, reason);
    return updated;
  }

  async requestMoreInfo(id: string, admin: AuthUser, input: RequestMoreInfoInput) {
    const reason = this.requiredString(input.reason, "补充材料说明不能为空");
    const application = await this.ensureApplication(id);
    const update: CoachReviewUpdateData = {
      verificationStatus: "need_more_info",
      verificationRemark: reason,
      status: "draft"
    };

    const updated = await this.coachesRepository.updateReviewStatus(id, update);
    await this.writeReviewLog(admin.id, "coach_application_more_info_requested", application, updated, reason);
    return updated;
  }

  async listOwnVenues(user: AuthUser) {
    const coach = await this.ensureApprovedCoach(user.id);
    return this.coachesRepository.listCoachVenues(coach.id);
  }

  async createOwnVenue(user: AuthUser, input: CreateCoachVenueInput) {
    const coach = await this.ensureApprovedCoach(user.id);
    const normalized = await this.normalizeCoachVenueCreateInput(input);
    const coachVenue = await this.coachesRepository.createCoachVenue(coach.id, normalized);
    await this.coachesRepository.refreshCoachPublishStatus(coach.id);
    return coachVenue;
  }

  async updateOwnVenue(user: AuthUser, id: string, input: UpdateCoachVenueInput) {
    const coach = await this.ensureApprovedCoach(user.id);
    const updated = await this.coachesRepository.updateCoachVenue(coach.id, id, this.normalizeCoachVenueUpdateInput(input));

    if (!updated) {
      throw new NotFoundException("授课场地不存在或不属于当前教练");
    }

    await this.coachesRepository.refreshCoachPublishStatus(coach.id);
    return updated;
  }

  async deleteOwnVenue(user: AuthUser, id: string) {
    const coach = await this.ensureApprovedCoach(user.id);
    const updated = await this.coachesRepository.deactivateCoachVenue(coach.id, id);

    if (!updated) {
      throw new NotFoundException("授课场地不存在或不属于当前教练");
    }

    await this.coachesRepository.refreshCoachPublishStatus(coach.id);
    return updated;
  }

  async listOwnPricing(user: AuthUser) {
    const coach = await this.ensureApprovedCoach(user.id);
    return this.coachesRepository.listCoachPricing(coach.id);
  }

  async createOwnPricing(user: AuthUser, input: CreateCoachPricingInput) {
    const coach = await this.ensureApprovedCoach(user.id);
    const pricing = await this.coachesRepository.createCoachPricing(coach.id, this.normalizeCoachPricingCreateInput(input));
    await this.coachesRepository.refreshCoachPublishStatus(coach.id);
    return pricing;
  }

  async updateOwnPricing(user: AuthUser, id: string, input: UpdateCoachPricingInput) {
    const coach = await this.ensureApprovedCoach(user.id);
    const updated = await this.coachesRepository.updateCoachPricing(coach.id, id, this.normalizeCoachPricingUpdateInput(input));

    if (!updated) {
      throw new NotFoundException("课程价格不存在或不属于当前教练");
    }

    await this.coachesRepository.refreshCoachPublishStatus(coach.id);
    return updated;
  }

  async deleteOwnPricing(user: AuthUser, id: string) {
    const coach = await this.ensureApprovedCoach(user.id);
    const updated = await this.coachesRepository.deactivateCoachPricing(coach.id, id);

    if (!updated) {
      throw new NotFoundException("课程价格不存在或不属于当前教练");
    }

    await this.coachesRepository.refreshCoachPublishStatus(coach.id);
    return updated;
  }

  async listPublicCoaches(query: PublicCoachListQuery) {
    const parsed = this.parsePublicCoachListQuery(query);
    const coaches = await this.coachesRepository.listPublicCoaches({
      city: parsed.city,
      district: parsed.district,
      keyword: parsed.keyword
    });
    const total = coaches.length;
    const start = (parsed.page - 1) * parsed.pageSize;

    return {
      items: coaches.slice(start, start + parsed.pageSize),
      total,
      page: parsed.page,
      pageSize: parsed.pageSize
    };
  }

  async getPublicCoach(id: string) {
    const coach = await this.coachesRepository.findPublicCoachById(id);

    if (!coach) {
      throw new NotFoundException("教练不存在或暂未公开展示");
    }

    return coach;
  }

  async listVenuePublicCoaches(venueId: string) {
    return {
      items: await this.coachesRepository.listPublicCoachesByVenueId(venueId)
    };
  }

  private async ensureApplication(id: string) {
    const application = await this.coachesRepository.findApplicationById(id);

    if (!application) {
      throw new NotFoundException("教练申请不存在");
    }

    return application;
  }

  private async ensureApprovedCoach(userId: string) {
    const coach = await this.coachesRepository.findApplicationByUserId(userId);

    if (!coach) {
      throw new NotFoundException("请先提交教练入驻申请");
    }

    if (coach.verificationStatus !== "approved") {
      throw new BadRequestException("教练审核通过后才能设置授课地点和价格");
    }

    if (coach.status === "suspended") {
      throw new BadRequestException("教练账号已暂停，不能设置授课地点和价格");
    }

    return coach;
  }

  private normalizeApplicationInput(input: SubmitCoachApplicationInput): SubmitCoachApplicationData {
    const base = this.normalizeBaseInput(input, true) as CoachApplicationBaseInput;
    const certifications = [
      this.normalizeCertification(
        "certificate",
        "资格证书说明",
        input.certificateDescription,
        input.certificateFileUrl,
        "mock://coach-certifications/certificate"
      ),
      this.normalizeCertification(
        "award",
        "奖项说明",
        input.awardDescription,
        input.awardFileUrl,
        "mock://coach-certifications/award"
      ),
      this.normalizeCertification(
        "experience",
        "教学经历说明",
        input.experienceDescription,
        input.experienceFileUrl,
        "mock://coach-certifications/experience"
      )
    ].filter((certification) => certification !== null);

    if (!certifications.length) {
      throw new BadRequestException("请至少填写一项证书、奖项或教学经历说明");
    }

    return {
      ...base,
      certifications
    };
  }

  private normalizeProfileUpdateInput(input: UpdateCoachProfileInput): UpdateCoachProfileData {
    return this.normalizeBaseInput(input, false);
  }

  private async normalizeCoachVenueCreateInput(input: CreateCoachVenueInput): Promise<CoachVenueCreateData> {
    const venueId = this.requiredString(input.venueId, "场地 ID 不能为空");
    const venue = await this.coachesRepository.findVenueById(venueId);

    if (!venue || venue.status !== "active") {
      throw new BadRequestException("只能绑定 active 状态的场地");
    }

    return {
      venueId,
      includeVenueFee: Boolean(input.includeVenueFee),
      venueFeeDescription: input.venueFeeDescription?.trim() || null,
      isRecommended: Boolean(input.isRecommended),
      status: this.optionalCoachVenueStatus(input.status) ?? "active"
    };
  }

  private normalizeCoachVenueUpdateInput(input: UpdateCoachVenueInput): CoachVenueUpdateData {
    const data: CoachVenueUpdateData = {};

    if (input.includeVenueFee !== undefined) {
      data.includeVenueFee = Boolean(input.includeVenueFee);
    }

    if (input.venueFeeDescription !== undefined) {
      data.venueFeeDescription = input.venueFeeDescription?.trim() || null;
    }

    if (input.isRecommended !== undefined) {
      data.isRecommended = Boolean(input.isRecommended);
    }

    if (input.status !== undefined) {
      data.status = this.optionalCoachVenueStatus(input.status);
    }

    return data;
  }

  private normalizeCoachPricingCreateInput(input: CreateCoachPricingInput): CoachPricingCreateData {
    return {
      courseType: this.optionalCourseType(input.courseType) ?? "private_1v1",
      durationMinutes: this.positiveRequiredInteger(input.durationMinutes, "课程时长必须是正整数"),
      price: this.positiveRequiredInteger(input.price, "课程价格必须是正整数，单位为分"),
      includeVenueFee: Boolean(input.includeVenueFee),
      description: input.description?.trim() || null,
      status: this.optionalPricingStatus(input.status) ?? "active"
    };
  }

  private normalizeCoachPricingUpdateInput(input: UpdateCoachPricingInput): CoachPricingUpdateData {
    const data: CoachPricingUpdateData = {};

    if (input.courseType !== undefined) {
      data.courseType = this.optionalCourseType(input.courseType);
    }

    if (input.durationMinutes !== undefined) {
      data.durationMinutes = this.positiveRequiredInteger(input.durationMinutes, "课程时长必须是正整数");
    }

    if (input.price !== undefined) {
      data.price = this.positiveRequiredInteger(input.price, "课程价格必须是正整数，单位为分");
    }

    if (input.includeVenueFee !== undefined) {
      data.includeVenueFee = Boolean(input.includeVenueFee);
    }

    if (input.description !== undefined) {
      data.description = input.description?.trim() || null;
    }

    if (input.status !== undefined) {
      data.status = this.optionalPricingStatus(input.status);
    }

    return data;
  }

  private normalizeBaseInput(input: UpdateCoachProfileInput, requireBase: boolean) {
    const data: UpdateCoachProfileData = {};

    if (requireBase || input.realName !== undefined) {
      data.realName = this.requiredString(input.realName, "真实姓名不能为空");
    }

    if (requireBase || input.displayName !== undefined) {
      data.displayName = this.requiredString(input.displayName, "展示名称不能为空");
    }

    if (requireBase || input.city !== undefined) {
      data.city = input.city?.trim() || "深圳";
    }

    if (requireBase || input.teachingYears !== undefined) {
      data.teachingYears = this.nonNegativeInteger(input.teachingYears, "教学年限格式不正确");
    }

    if (requireBase || input.bio !== undefined) {
      data.bio = input.bio?.trim() || null;
    }

    if (requireBase || input.skillTags !== undefined) {
      data.skillTags = Array.isArray(input.skillTags)
        ? input.skillTags.map((tag) => tag.trim()).filter(Boolean)
        : [];
    }

    return data;
  }

  private normalizeCertification(
    certType: "certificate" | "award" | "experience",
    title: string,
    description: string | null | undefined,
    fileUrl: string | null | undefined,
    fallbackFileUrl: string
  ) {
    const normalizedDescription = description?.trim();
    const normalizedFileUrl = fileUrl?.trim();

    if (!normalizedDescription && !normalizedFileUrl) {
      return null;
    }

    return {
      certType,
      title,
      description: normalizedDescription || "仅提供材料 URL",
      fileUrl: normalizedFileUrl || fallbackFileUrl
    };
  }

  private parseListQuery(query: CoachApplicationListQuery): ParsedListQuery {
    return {
      status: this.optionalVerificationStatus(query.status),
      keyword: query.keyword?.trim() || undefined,
      page: this.positiveInteger(query.page, 1),
      pageSize: Math.min(this.positiveInteger(query.pageSize, 20), 100)
    };
  }

  private parsePublicCoachListQuery(query: PublicCoachListQuery): ParsedPublicCoachListQuery {
    return {
      city: query.city?.trim() || undefined,
      district: query.district?.trim() || undefined,
      keyword: query.keyword?.trim() || undefined,
      page: this.positiveInteger(query.page, 1),
      pageSize: Math.min(this.positiveInteger(query.pageSize, 20), 100)
    };
  }

  private optionalVerificationStatus(value: CoachVerificationStatus | undefined) {
    if (!value) {
      return undefined;
    }

    if (!verificationStatuses.includes(value)) {
      throw new BadRequestException("教练审核状态不正确");
    }

    return value;
  }

  private optionalCoachLevel(value: CoachLevel | undefined) {
    if (!value) {
      return undefined;
    }

    if (!coachLevels.includes(value)) {
      throw new BadRequestException("教练等级不正确");
    }

    return value;
  }

  private optionalCoachVenueStatus(value: CoachVenueStatus | undefined) {
    if (!value) {
      return undefined;
    }

    if (!coachVenueStatuses.includes(value)) {
      throw new BadRequestException("授课场地状态不正确");
    }

    return value;
  }

  private optionalPricingStatus(value: PricingStatus | undefined) {
    if (!value) {
      return undefined;
    }

    if (!pricingStatuses.includes(value)) {
      throw new BadRequestException("课程价格状态不正确");
    }

    return value;
  }

  private optionalCourseType(value: CourseType | undefined) {
    if (!value) {
      return undefined;
    }

    if (!courseTypes.includes(value)) {
      throw new BadRequestException("第一版只支持 private_1v1 课程类型");
    }

    return value;
  }

  private requiredString(value: string | undefined, message: string) {
    const normalized = value?.trim();

    if (!normalized) {
      throw new BadRequestException(message);
    }

    return normalized;
  }

  private nonNegativeInteger(value: number | string | undefined, message: string) {
    const parsed = Number(value);

    if (!Number.isInteger(parsed) || parsed < 0) {
      throw new BadRequestException(message);
    }

    return parsed;
  }

  private positiveRequiredInteger(value: number | string | undefined, message: string) {
    const parsed = Number(value);

    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new BadRequestException(message);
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

  private async writeReviewLog(
    adminId: string,
    actionType: string,
    before: CoachApplicationDto,
    after: CoachApplicationDto,
    remark: string | null
  ) {
    await this.coachesRepository.createAdminLog({
      adminId,
      actionType,
      targetType: "coach_profile",
      targetId: after.id,
      beforeData: this.reviewSnapshot(before),
      afterData: this.reviewSnapshot(after),
      remark
    });
  }

  private reviewSnapshot(application: CoachApplicationDto) {
    return {
      verificationStatus: application.verificationStatus,
      verificationRemark: application.verificationRemark,
      level: application.level,
      status: application.status
    };
  }
}
