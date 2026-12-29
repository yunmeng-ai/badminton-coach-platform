import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { PrismaVenuesRepository } from "./prisma-venues.repository";
import { VENUES_REPOSITORY } from "./venues.repository";
import { VenuesController } from "./venues.controller";
import { VenuesService } from "./venues.service";

@Module({
  imports: [DatabaseModule],
  controllers: [VenuesController],
  providers: [
    VenuesService,
    {
      provide: VENUES_REPOSITORY,
      useClass: PrismaVenuesRepository
    }
  ],
  exports: [VenuesService, VENUES_REPOSITORY]
})
export class VenuesModule {}

