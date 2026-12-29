import { Controller, Get } from "@nestjs/common";
import { Public } from "./auth/public.decorator";

const appName = "梦笔生花";
const firstCity = "深圳";
const sportType = "badminton";

@Controller()
export class AppController {
  @Public()
  @Get()
  getRoot() {
    return {
      name: appName,
      city: firstCity,
      sportType,
      status: "ok"
    };
  }
}
