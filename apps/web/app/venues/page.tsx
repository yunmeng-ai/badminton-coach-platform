import Link from "next/link";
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
  distanceMeters?: number;
};

type VenueListResponse = {
  items: Venue[];
  total: number;
};

type VenuesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default async function VenuesPage({ searchParams }: VenuesPageProps) {
  const params = await searchParams;
  const query = new URLSearchParams();

  for (const key of ["city", "district", "keyword", "latitude", "longitude"]) {
    const value = params[key];
    if (typeof value === "string" && value) {
      query.set(key, value);
    }
  }

  const data = await fetchVenues(query);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        description="按区域、关键词和距离筛选深圳羽毛球场地，从熟悉的上课地点开始发现适合自己的教练。"
        eyebrow="深圳场地"
        title="找到方便上课的羽毛球场"
      />

      <Card className="mt-6 p-4 sm:p-5">
        <form className="grid gap-3 md:grid-cols-5">
          <FilterInput name="city" defaultValue={stringValue(params.city) || "深圳"} placeholder="城市" />
          <FilterInput name="district" defaultValue={stringValue(params.district)} placeholder="区域，如南山" />
          <FilterInput name="keyword" defaultValue={stringValue(params.keyword)} placeholder="场地名或地址" />
          <FilterInput name="latitude" defaultValue={stringValue(params.latitude)} placeholder="纬度，可选" />
          <FilterInput name="longitude" defaultValue={stringValue(params.longitude)} placeholder="经度，可选" />
          <div className="md:col-span-5">
            <Button type="submit">筛选场地</Button>
          </div>
        </form>
      </Card>

      {"error" in data ? (
        <EmptyState description={data.error} title="场地列表暂时无法加载" />
      ) : (
        <section className="mt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">共找到 <span className="font-semibold text-slate-950">{data.total}</span> 个场地</p>
            <Badge tone="emerald">active 场地</Badge>
          </div>
          {data.items.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.items.map((venue) => (
                <VenueCard key={venue.id} venue={venue} />
              ))}
            </div>
          ) : (
            <EmptyState description="可以调整区域或关键词后再试。" title="暂无符合条件的场地" />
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

function VenueCard({ venue }: { venue: Venue }) {
  return (
    <Link href={`/venues/${venue.id}`}>
      <Card className="h-full p-5 transition-colors hover:border-emerald-200 hover:bg-emerald-50/50">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Badge tone="sky">{venue.district ?? venue.city}</Badge>
            <h2 className="mt-3 text-lg font-semibold text-slate-950">{venue.name}</h2>
          </div>
          {venue.distanceMeters !== undefined ? <Badge tone="emerald">{formatDistance(venue.distanceMeters)}</Badge> : null}
        </div>
        <div className="mt-4 grid gap-3 text-sm leading-6 text-slate-600">
          <Info label="地址" value={venue.address} />
          <Info label="营业时间" value={venue.openingHours ?? "待场馆补充"} />
          <Info label="价格参考" value={venue.priceReference ?? "可联系场馆确认"} />
        </div>
        <p className="mt-5 text-sm font-medium text-emerald-700">查看场地详情</p>
      </Card>
    </Link>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-0.5 text-slate-700">{value}</p>
    </div>
  );
}

function formatDistance(distanceMeters: number) {
  if (distanceMeters < 1000) {
    return `${Math.round(distanceMeters)} 米`;
  }

  return `${(distanceMeters / 1000).toFixed(1)} 公里`;
}

async function fetchVenues(query: URLSearchParams): Promise<VenueListResponse | { error: string }> {
  try {
    const response = await fetch(`${apiUrl}/api/venues?${query.toString()}`, {
      cache: "no-store"
    });

    if (!response.ok) {
      return { error: `场地列表加载失败：${response.status}` };
    }

    return (await response.json()) as VenueListResponse;
  } catch {
    return { error: "场地列表加载失败，请确认 API 服务已启动。" };
  }
}

function stringValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}
