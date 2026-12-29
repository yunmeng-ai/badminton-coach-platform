import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card, EmptyState, PageHeader } from "@mengbi/ui";

type Venue = {
  id: string;
  name: string;
  city: string;
  district: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  openingHours: string | null;
  priceReference: string | null;
  description: string | null;
};

type VenueCoach = {
  id: string;
  displayName: string;
  teachingYears: number;
  level: string;
  bio: string | null;
  pricing: Array<{
    durationMinutes: number;
    price: number;
    includeVenueFee: boolean;
  }>;
};

type VenueCoachesResponse = {
  items: VenueCoach[];
};

type VenueDetailPageProps = {
  params: Promise<{ id: string }>;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default async function VenueDetailPage({ params }: VenueDetailPageProps) {
  const { id } = await params;
  const venue = await fetchVenue(id);
  const venueCoaches = await fetchVenueCoaches(id);

  if (!venue) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link className="text-sm font-medium text-emerald-700 hover:text-emerald-900" href="/venues">
        返回场地列表
      </Link>
      <section className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5 sm:p-6">
          <PageHeader
            description={venue.description ?? "这里是学员选择上课地点、了解场馆基础信息并继续查看可授课教练的入口。"}
            eyebrow={`${venue.city} · ${venue.district ?? "深圳场地"}`}
            title={venue.name}
          />
          <div className="mt-6 flex flex-wrap gap-2">
            <Badge tone="emerald">可预约场地</Badge>
            <Badge tone="sky">{venue.district ?? venue.city}</Badge>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-lg font-semibold text-slate-950">场地信息</h2>
          <dl className="mt-4 grid gap-4">
            <DetailItem label="地址" value={venue.address} />
            <DetailItem label="区域" value={venue.district ?? "待补充"} />
            <DetailItem label="营业时间" value={venue.openingHours ?? "待场馆补充"} />
            <DetailItem label="价格参考" value={venue.priceReference ?? "可联系场馆确认"} />
            <DetailItem label="经纬度" value={venue.latitude && venue.longitude ? `${venue.latitude}, ${venue.longitude}` : "待补充"} />
          </dl>
        </Card>
      </section>

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-950">可授课教练</h2>
            <p className="mt-1 text-sm text-slate-600">选择在该场地授课的认证教练，继续查看详情或发起预约。</p>
          </div>
          {"items" in venueCoaches ? <Badge tone="emerald">{venueCoaches.items.length} 位教练</Badge> : null}
        </div>
        {"error" in venueCoaches ? (
          <EmptyState description={venueCoaches.error} title="可授课教练暂时无法加载" />
        ) : venueCoaches.items.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {venueCoaches.items.map((coach) => (
              <CoachCard key={coach.id} coach={coach} />
            ))}
          </div>
        ) : (
          <EmptyState description="可以返回场地列表，查看其他场馆的可授课教练。" title="暂无公开可授课教练" />
        )}
      </section>
    </main>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm leading-6 text-slate-900">{value}</dd>
    </div>
  );
}

function CoachCard({ coach }: { coach: VenueCoach }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-950">{coach.displayName}</h3>
          <p className="mt-1 text-sm text-slate-600">{coach.teachingYears} 年教学 · {coach.level}</p>
        </div>
        <Badge tone="emerald">已认证</Badge>
      </div>
      <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">{coach.bio ?? "这位教练暂未填写个人简介。"}</p>
      <p className="mt-3 text-sm text-slate-500">价格：{coach.pricing.length ? coach.pricing.map((item) => `${item.durationMinutes} 分钟 ${formatPrice(item.price)}`).join("、") : "待补充"}</p>
      <div className="mt-5">
        <Link href={`/coaches/${coach.id}`}>
          <Button variant="outline">查看教练详情</Button>
        </Link>
      </div>
    </Card>
  );
}

async function fetchVenue(id: string): Promise<Venue | null> {
  try {
    const response = await fetch(`${apiUrl}/api/venues/${id}`, {
      cache: "no-store"
    });

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as Venue;
  } catch {
    return null;
  }
}

async function fetchVenueCoaches(id: string): Promise<VenueCoachesResponse | { error: string }> {
  try {
    const response = await fetch(`${apiUrl}/api/venues/${id}/coaches`, {
      cache: "no-store"
    });

    if (!response.ok) {
      return { error: `可授课教练加载失败：${response.status}` };
    }

    return (await response.json()) as VenueCoachesResponse;
  } catch {
    return { error: "可授课教练加载失败，请确认 API 服务已启动。" };
  }
}

function formatPrice(price: number) {
  return `¥${(price / 100).toFixed(2)}`;
}
