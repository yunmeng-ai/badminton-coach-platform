import { Body, Controller, Get, Inject, Param, Post, Put, Query } from "@nestjs/common";
import { Public } from "../auth/public.decorator";
import { Roles } from "../auth/roles.decorator";
import { VenuesService } from "./venues.service";
import type { CreateVenueInput, ListVenueQuery, UpdateVenueInput } from "./venues.repository";

@Controller()
export class VenuesController {
  constructor(@Inject(VenuesService) private readonly venuesService: VenuesService) {}

  @Public()
  @Get("venues")
  listPublicVenues(@Query() query: ListVenueQuery) {
    return this.venuesService.listPublic(query);
  }

  @Public()
  @Get("venues/:id")
  getPublicVenue(@Param("id") id: string) {
    return this.venuesService.getPublicById(id);
  }

  @Roles("admin")
  @Get("admin/venues")
  listAdminVenues(@Query() query: ListVenueQuery) {
    return this.venuesService.listAdmin(query);
  }

  @Roles("admin")
  @Post("admin/venues")
  createVenue(@Body() body: CreateVenueInput) {
    return this.venuesService.create(body);
  }

  @Roles("admin")
  @Put("admin/venues/:id")
  updateVenue(@Param("id") id: string, @Body() body: UpdateVenueInput) {
    return this.venuesService.update(id, body);
  }

  @Roles("admin")
  @Post("admin/venues/:id/inactivate")
  inactivateVenue(@Param("id") id: string) {
    return this.venuesService.inactivate(id);
  }
}
