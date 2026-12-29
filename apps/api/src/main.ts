import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.enableCors({
    origin: [
      "http://localhost:3000",
      "http://localhost:3001",
      ...(process.env.DEV_WEB_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean)
    ]
  });
  const port = Number(process.env.API_PORT ?? 4000);
  const host = process.env.API_HOST ?? "127.0.0.1";
  await app.listen(port, host);
  console.log(`API server is running on http://${host}:${port}`);
}

void bootstrap();
