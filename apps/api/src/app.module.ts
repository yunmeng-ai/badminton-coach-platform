import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AuthModule } from "./auth/auth.module";
import { ChatsModule } from "./chats/chats.module";
import { CoachesModule } from "./coaches/coaches.module";
import { OrdersModule } from "./orders/orders.module";
import { ProbeController } from "./probe.controller";
import { VenuesModule } from "./venues/venues.module";

@Module({
  imports: [AuthModule, VenuesModule, CoachesModule, ChatsModule, OrdersModule],
  controllers: [AppController, ProbeController]
})
export class AppModule {}
