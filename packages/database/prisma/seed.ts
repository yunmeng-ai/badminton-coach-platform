import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const defaultDatabaseUrl =
  "postgresql://localhost:5432/badminton_coach_demo?schema=public";

loadRootEnv();

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL ?? defaultDatabaseUrl
  })
});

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

const shenzhenVenues = [
  {
    id: "venue_shenzhen_bay_sports_center",
    name: "深圳湾体育中心羽毛球馆",
    district: "南山区",
    address: "深圳市南山区滨海大道深圳湾体育中心",
    latitude: 22.517,
    longitude: 113.941,
    priceReference: "80-140 元/小时",
    openingHours: "09:00-22:00"
  },
  {
    id: "venue_futian_sports_park",
    name: "福田体育公园羽毛球馆",
    district: "福田区",
    address: "深圳市福田区福强路福田体育公园",
    latitude: 22.525,
    longitude: 114.055,
    priceReference: "90-150 元/小时",
    openingHours: "09:00-22:30"
  },
  {
    id: "venue_nanshan_culture_sports_center",
    name: "南山文体中心羽毛球馆",
    district: "南山区",
    address: "深圳市南山区南山大道南山文体中心",
    latitude: 22.533,
    longitude: 113.929,
    priceReference: "70-130 元/小时",
    openingHours: "08:30-22:00"
  },
  {
    id: "venue_baoan_gymnasium",
    name: "宝安体育馆羽毛球场",
    district: "宝安区",
    address: "深圳市宝安区新湖路宝安体育馆",
    latitude: 22.562,
    longitude: 113.887,
    priceReference: "80-130 元/小时",
    openingHours: "09:00-22:00"
  },
  {
    id: "venue_longgang_universiade_center",
    name: "龙岗大运中心羽毛球馆",
    district: "龙岗区",
    address: "深圳市龙岗区龙翔大道大运中心",
    latitude: 22.694,
    longitude: 114.213,
    priceReference: "70-120 元/小时",
    openingHours: "09:00-22:00"
  },
  {
    id: "venue_luohu_gymnasium",
    name: "罗湖体育馆羽毛球馆",
    district: "罗湖区",
    address: "深圳市罗湖区经二路罗湖体育馆",
    latitude: 22.566,
    longitude: 114.153,
    priceReference: "70-120 元/小时",
    openingHours: "08:30-22:00"
  },
  {
    id: "venue_yantian_sports_center",
    name: "盐田体育中心羽毛球馆",
    district: "盐田区",
    address: "深圳市盐田区海景二路盐田体育中心",
    latitude: 22.556,
    longitude: 114.242,
    priceReference: "60-110 元/小时",
    openingHours: "09:00-21:30"
  },
  {
    id: "venue_longhua_culture_sports_center",
    name: "龙华文体中心羽毛球馆",
    district: "龙华区",
    address: "深圳市龙华区龙华大道龙华文体中心",
    latitude: 22.659,
    longitude: 114.032,
    priceReference: "70-120 元/小时",
    openingHours: "09:00-22:00"
  },
  {
    id: "venue_guangming_mass_sports_center",
    name: "光明群众体育中心羽毛球馆",
    district: "光明区",
    address: "深圳市光明区光侨路群众体育中心",
    latitude: 22.748,
    longitude: 113.936,
    priceReference: "60-100 元/小时",
    openingHours: "09:00-21:30"
  },
  {
    id: "venue_pingshan_sports_center",
    name: "坪山体育中心羽毛球馆",
    district: "坪山区",
    address: "深圳市坪山区体育一路坪山体育中心",
    latitude: 22.693,
    longitude: 114.35,
    priceReference: "60-100 元/小时",
    openingHours: "09:00-21:30"
  }
] as const;

const demoCoachCertifications = [
  {
    id: "cert_demo_coach_certificate",
    certType: "certificate",
    title: "资格证书说明",
    description: "中国羽协初级教练员证书",
    fileUrl: "mock://coach-certifications/demo-certificate"
  },
  {
    id: "cert_demo_coach_award",
    certType: "award",
    title: "奖项说明",
    description: "深圳市业余羽毛球公开赛前三",
    fileUrl: "mock://coach-certifications/demo-award"
  },
  {
    id: "cert_demo_coach_experience",
    certType: "experience",
    title: "教学经历说明",
    description: "五年青少年羽毛球私教经验",
    fileUrl: "mock://coach-certifications/demo-experience"
  }
] as const;

async function main() {
  const admin = await prisma.user.upsert({
    where: { phone: "18800000001" },
    update: {
      role: "admin",
      nickname: "梦笔生花管理员",
      status: "active"
    },
    create: {
      phone: "18800000001",
      role: "admin",
      nickname: "梦笔生花管理员"
    }
  });

  const student = await prisma.user.upsert({
    where: { phone: "18800000002" },
    update: {
      role: "student",
      nickname: "测试学员",
      status: "active"
    },
    create: {
      phone: "18800000002",
      role: "student",
      nickname: "测试学员"
    }
  });

  await prisma.studentProfile.upsert({
    where: { userId: student.id },
    update: {
      city: "深圳"
    },
    create: {
      userId: student.id,
      city: "深圳"
    }
  });

  const coach = await prisma.user.upsert({
    where: { phone: "18800000003" },
    update: {
      role: "coach",
      nickname: "测试教练",
      status: "active"
    },
    create: {
      phone: "18800000003",
      role: "coach",
      nickname: "测试教练"
    }
  });

  const coachProfile = await prisma.coachProfile.upsert({
    where: { userId: coach.id },
    update: {
      realName: "王教练",
      displayName: "测试教练",
      city: "深圳",
      bio: "专注成人零基础和青少年基础训练，擅长步法、发接发和双打轮转。",
      teachingYears: 6,
      skillTags: ["零基础", "步法", "双打"],
      level: "L3",
      verificationStatus: "approved",
      verificationRemark: "seed 演示教练，已审核通过",
      status: "online"
    },
    create: {
      userId: coach.id,
      realName: "王教练",
      displayName: "测试教练",
      city: "深圳",
      bio: "专注成人零基础和青少年基础训练，擅长步法、发接发和双打轮转。",
      teachingYears: 6,
      skillTags: ["零基础", "步法", "双打"],
      level: "L3",
      verificationStatus: "approved",
      verificationRemark: "seed 演示教练，已审核通过",
      status: "online"
    }
  });

  for (const venue of shenzhenVenues) {
    await prisma.venue.upsert({
      where: { id: venue.id },
      update: {
        name: venue.name,
        city: "深圳",
        district: venue.district,
        address: venue.address,
        latitude: venue.latitude,
        longitude: venue.longitude,
        priceReference: venue.priceReference,
        openingHours: venue.openingHours,
        status: "active",
        deletedAt: null
      },
      create: {
        ...venue,
        city: "深圳",
        status: "active"
      }
    });
  }

  for (const certification of demoCoachCertifications) {
    await prisma.coachCertification.upsert({
      where: { id: certification.id },
      update: {
        coachId: coachProfile.id,
        certType: certification.certType,
        title: certification.title,
        description: certification.description,
        fileUrl: certification.fileUrl,
        status: "approved",
        deletedAt: null
      },
      create: {
        id: certification.id,
        coachId: coachProfile.id,
        certType: certification.certType,
        title: certification.title,
        description: certification.description,
        fileUrl: certification.fileUrl,
        status: "approved"
      }
    });
  }

  await prisma.coachVenue.upsert({
    where: {
      coachId_venueId: {
        coachId: coachProfile.id,
        venueId: "venue_shenzhen_bay_sports_center"
      }
    },
    update: {
      includeVenueFee: false,
      venueFeeDescription: "场地费现场自理",
      isRecommended: true,
      status: "active",
      deletedAt: null
    },
    create: {
      coachId: coachProfile.id,
      venueId: "venue_shenzhen_bay_sports_center",
      includeVenueFee: false,
      venueFeeDescription: "场地费现场自理",
      isRecommended: true,
      status: "active"
    }
  });

  await prisma.coachVenue.upsert({
    where: {
      coachId_venueId: {
        coachId: coachProfile.id,
        venueId: "venue_futian_sports_park"
      }
    },
    update: {
      includeVenueFee: true,
      venueFeeDescription: "价格包含基础场地费",
      isRecommended: false,
      status: "active",
      deletedAt: null
    },
    create: {
      coachId: coachProfile.id,
      venueId: "venue_futian_sports_park",
      includeVenueFee: true,
      venueFeeDescription: "价格包含基础场地费",
      isRecommended: false,
      status: "active"
    }
  });

  await prisma.coachPricing.upsert({
    where: {
      id: "pricing_demo_coach_private_60"
    },
    update: {
      coachId: coachProfile.id,
      courseType: "private_1v1",
      durationMinutes: 60,
      price: 30000,
      includeVenueFee: false,
      description: "1v1 基础训练课",
      status: "active",
      deletedAt: null
    },
    create: {
      id: "pricing_demo_coach_private_60",
      coachId: coachProfile.id,
      courseType: "private_1v1",
      durationMinutes: 60,
      price: 30000,
      includeVenueFee: false,
      description: "1v1 基础训练课",
      status: "active"
    }
  });

  await prisma.coachPricing.upsert({
    where: {
      id: "pricing_demo_coach_private_90"
    },
    update: {
      coachId: coachProfile.id,
      courseType: "private_1v1",
      durationMinutes: 90,
      price: 42000,
      includeVenueFee: true,
      description: "1v1 强化训练课，含基础场地费",
      status: "active",
      deletedAt: null
    },
    create: {
      id: "pricing_demo_coach_private_90",
      coachId: coachProfile.id,
      courseType: "private_1v1",
      durationMinutes: 90,
      price: 42000,
      includeVenueFee: true,
      description: "1v1 强化训练课，含基础场地费",
      status: "active"
    }
  });

  console.log({
    admin: admin.phone,
    student: student.phone,
    coach: coach.phone,
    demoCoach: coachProfile.displayName,
    venues: shenzhenVenues.length,
    coachVenues: 2,
    coachPricing: 2
  });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    process.exit(1);
  });
