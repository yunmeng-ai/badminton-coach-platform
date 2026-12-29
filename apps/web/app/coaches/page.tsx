import Link from "next/link";
import { Badge, Button, Card, EmptyState, PageHeader } from "@mengbi/ui";

type PublicCoach = {
  id: string;
  displayName: string;
  city: string;
  bio: string | null;
  teachingYears: number;
  level: string;
  verificationStatus: string;
  ratingScore?: number;
  ratingCount?: number;
  venues: Array<{
    venue: {
      name: string;
      district: string | null;
    };
  }>;
  pricing: Array<{
    durationMinutes: number;
    price: number;
    includeVenueFee: boolean;
  }>;
};

type CoachListResponse = {
  items: PublicCoach[];
  total: number;
};

type CoachesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default async function CoachesPage({ searchParams }: CoachesPageProps) {
  const params = await searchParams;
  const query = new URLSearchParams();

  for (const key of ["city", "district", "keyword"]) {
    const value = params[key];
    if (typeof value === "string" && value) {
      query.set(key, value);
    }
  }

  const data = await fetchCoaches(query);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        description="浏览已审核通过并上线展示的羽毛球教练，按区域或关键词找到适合自己的陪练与课程。"
        eyebrow="认证教练"
        title="选择适合你的深圳羽毛球教练"
      />

      <Card className="mt-6 p-4 sm:p-5">
        <form className="grid gap-3 md:grid-cols-[1fr_1fr_1.5fr_auto]">
          <FilterInput name="city" defaultValue={stringValue(params.city) || "深圳"} placeholder="城市" />
          <FilterInput name="district" defaultValue={stringValue(params.district)} placeholder="区域，如福田" />
          <FilterInput name="keyword" defaultValue={stringValue(params.keyword)} placeholder="教练名、场地或关键词" />
          <Button type="submit">筛选教练</Button>
        </form>
      </Card>

      {"error" in data ? (
        <EmptyState description={data.error} title="教练列表暂时无法加载" />
      ) : (
        <section className="mt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">共找到 <span className="font-semibold text-slate-950">{data.total}</span> 位教练</p>
            <div className="flex gap-2">
              <Badge tone="emerald">已认证</Badge>
              <Badge tone="sky">可预约</Badge>
            </div>
          </div>
          {data.items.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.items.map((coach) => (
                <CoachCard key={coach.id} coach={coach} />
              ))}
            </div>
          ) : (
            <EmptyState description="可以调整区域或关键词后再试。" title="暂无符合条件的教练" />
          )}
        </section>
      )}
    </main>
  );
}

function FilterInput({ defaultValue, name, placeholder }: { defaultValue: string; name: string; placeholder: string }) {
  return (
    <input
      className="h-11 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none transition-colors focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
      defaultValue={defaultValue}
      name={name}
      placeholder={placeholder}
    />
  );
}

function CoachCard({ coach }: { coach: PublicCoach }) {
  const priceStart = lowestPrice(coach.pricing);

  return (
    <Link href={`/coaches/${coach.id}`}>
      <Card className="h-full p-5 transition-colors hover:border-emerald-200 hover:bg-emerald-50/50">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">{coach.displayName}</h2>
            <p className="mt-1 text-sm text-slate-600">{coach.city} · {coach.teachingYears} 年教学</p>
          </div>
          <Badge tone="emerald">已认证</Badge>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="sky">{coach.level}</Badge>
          <Badge tone="emerald">可预约</Badge>
          <Badge tone="amber">{formatRating(coach.ratingScore, coach.ratingCount)}</Badge>
        </div>
        <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-600">{coach.bio ?? "这位教练暂未填写个人简介。"}</p>
        <div className="mt-4 grid gap-2 text-sm text-slate-600">
          <p>授课场地：{coach.venues.length ? coach.venues.map((item) => item.venue.name).join("、") : "待补充"}</p>
          <p className="font-medium text-slate-950">价格起点：{priceStart === null ? "待补充" : `${formatPrice(priceStart)} 起`}</p>
        </div>
        <p className="mt-5 text-sm font-medium text-emerald-700">查看教练详情</p>
      </Card>
    </Link>
  );
}

async function fetchCoaches(query: URLSearchParams): Promise<CoachListResponse | { error: string }> {
  try {
    const response = await fetch(`${apiUrl}/api/coaches?${query.toString()}`, {
      cache: "no-store"
    });

    if (!response.ok) {
      return { error: `教练列表加载失败：${response.status}` };
    }

    return (await response.json()) as CoachListResponse;
  } catch {
    return { error: "教练列表加载失败，请确认 API 服务已启动。" };
  }
}

function stringValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

function formatPrice(price: number) {
  return `¥${(price / 100).toFixed(2)}`;
}

function lowestPrice(pricing: PublicCoach["pricing"]) {
  if (!pricing.length) {
    return null;
  }

  return Math.min(...pricing.map((item) => item.price));
}

function formatRating(score?: number, count?: number) {
  if (!count) {
    return "暂无评价";
  }

  return `${((score ?? 0) / 100).toFixed(1)} 分 · ${count} 条`;
}
