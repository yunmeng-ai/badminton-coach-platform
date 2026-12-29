import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { CoachesController } from "./coaches.controller";
import { CoachesService } from "./coaches.service";
import { COACHES_REPOSITORY } from "./coaches.repository";
import { PrismaCoachesRepository } from "./prisma-coaches.repository";

@Module({
  imports: [DatabaseModule],
  controllers: [CoachesController],
  providers: [
    CoachesService,
    {
      provide: COACHES_REPOSITORY,
      useClass: PrismaCoachesRepository
    }
  ],
  exports: [CoachesService, COACHES_REPOSITORY]
})
export class CoachesModule {}
