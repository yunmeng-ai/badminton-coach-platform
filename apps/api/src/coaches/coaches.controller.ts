import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Query } from "@nestjs/common";
import { CurrentUser } from "../auth/current-user.decorator";
import { Public } from "../auth/public.decorator";
import { Roles } from "../auth/roles.decorator";
import type { AuthUser } from "../users/users.repository";
import {
  CoachesService,
  type ApproveCoachApplicationInput,
  type CreateCoachPricingInput,
  type CreateCoachVenueInput,
  type RejectCoachApplicationInput,
  type RequestMoreInfoInput,
  type SubmitCoachApplicationInput,
  type UpdateCoachPricingInput,
  type UpdateCoachProfileInput,
  type UpdateCoachVenueInput
} from "./coaches.service";
import type { CoachApplicationListQuery, PublicCoachListQuery } from "./coaches.repository";

@Controller()
export class CoachesController {
  constructor(@Inject(CoachesService) private readonly coachesService: CoachesService) {}

  @Roles("coach")
  @Post("coach/applications")
  submitApplication(@CurrentUser() user: AuthUser, @Body() body: SubmitCoachApplicationInput) {
    return this.coachesService.submitApplication(user, body);
  }

  @Roles("coach")
  @Get("coach/application")
  getOwnApplication(@CurrentUser() user: AuthUser) {
    return this.coachesService.getOwnApplication(user);
  }

  @Roles("coach")
  @Put("coach/profile")
  updateOwnProfile(@CurrentUser() user: AuthUser, @Body() body: UpdateCoachProfileInput) {
    return this.coachesService.updateOwnProfile(user, body);
  }

  @Roles("coach")
  @Get("coach/venues")
  listOwnVenues(@CurrentUser() user: AuthUser) {
    return this.coachesService.listOwnVenues(user);
  }

  @Roles("coach")
  @Post("coach/venues")
  createOwnVenue(@CurrentUser() user: AuthUser, @Body() body: CreateCoachVenueInput) {
    return this.coachesService.createOwnVenue(user, body);
  }

  @Roles("coach")
  @Put("coach/venues/:id")
  updateOwnVenue(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: UpdateCoachVenueInput) {
    return this.coachesService.updateOwnVenue(user, id, body);
  }

  @Roles("coach")
  @Delete("coach/venues/:id")
  deleteOwnVenue(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.coachesService.deleteOwnVenue(user, id);
  }

  @Roles("coach")
  @Get("coach/pricing")
  listOwnPricing(@CurrentUser() user: AuthUser) {
    return this.coachesService.listOwnPricing(user);
  }

  @Roles("coach")
  @Post("coach/pricing")
  createOwnPricing(@CurrentUser() user: AuthUser, @Body() body: CreateCoachPricingInput) {
    return this.coachesService.createOwnPricing(user, body);
  }

  @Roles("coach")
  @Put("coach/pricing/:id")
  updateOwnPricing(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: UpdateCoachPricingInput) {
    return this.coachesService.updateOwnPricing(user, id, body);
  }

  @Roles("coach")
  @Delete("coach/pricing/:id")
  deleteOwnPricing(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.coachesService.deleteOwnPricing(user, id);
  }

  @Public()
  @Get("venues/:id/coaches")
  listVenueCoaches(@Param("id") id: string) {
    return this.coachesService.listVenuePublicCoaches(id);
  }

  @Public()
  @Get("coaches")
  listPublicCoaches(@Query() query: PublicCoachListQuery) {
    return this.coachesService.listPublicCoaches(query);
  }

  @Public()
  @Get("coaches/:id")
  getPublicCoach(@Param("id") id: string) {
    return this.coachesService.getPublicCoach(id);
  }

  @Roles("admin")
  @Get("admin/coaches/applications")
  listApplications(@Query() query: CoachApplicationListQuery) {
    return this.coachesService.listApplications(query);
  }

  @Roles("admin")
  @Get("admin/coaches/applications/:id")
  getApplicationDetail(@Param("id") id: string) {
    return this.coachesService.getApplicationDetail(id);
  }

  @Roles("admin")
  @Post("admin/coaches/applications/:id/approve")
  approveApplication(
    @Param("id") id: string,
    @CurrentUser() user: AuthUser,
    @Body() body: ApproveCoachApplicationInput
  ) {
    return this.coachesService.approveApplication(id, user, body);
  }

  @Roles("admin")
  @Post("admin/coaches/applications/:id/reject")
  rejectApplication(
    @Param("id") id: string,
    @CurrentUser() user: AuthUser,
    @Body() body: RejectCoachApplicationInput
  ) {
    return this.coachesService.rejectApplication(id, user, body);
  }

  @Roles("admin")
  @Post("admin/coaches/applications/:id/request-more-info")
  requestMoreInfo(
    @Param("id") id: string,
    @CurrentUser() user: AuthUser,
    @Body() body: RequestMoreInfoInput
  ) {
    return this.coachesService.requestMoreInfo(id, user, body);
  }
}
