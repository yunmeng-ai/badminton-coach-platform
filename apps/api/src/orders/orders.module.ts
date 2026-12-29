import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { ORDERS_REPOSITORY } from "./orders.repository";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";
import { PrismaOrdersRepository } from "./prisma-orders.repository";

@Module({
  imports: [DatabaseModule],
  controllers: [OrdersController],
  providers: [
    OrdersService,
    {
      provide: ORDERS_REPOSITORY,
      useClass: PrismaOrdersRepository
    }
  ],
  exports: [OrdersService, ORDERS_REPOSITORY]
})
export class OrdersModule {}
