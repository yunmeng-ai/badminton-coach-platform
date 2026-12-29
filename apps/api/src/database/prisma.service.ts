import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@mengbi/database";
import { PrismaPg } from "@prisma/adapter-pg";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const defaultDatabaseUrl =
  "postgresql://localhost:5432/badminton_coach_demo?schema=public";

loadRootEnv();

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({
      adapter: new PrismaPg({
        connectionString: process.env.DATABASE_URL ?? defaultDatabaseUrl
      })
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

function loadRootEnv() {
  const envPath = resolve(process.cwd(), "../../.env");

  if (!existsSync(envPath)) {
    return;
  }

  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim().replace(/^["']|["']$/g, "");

    process.env[key] ??= value;
  }
}
