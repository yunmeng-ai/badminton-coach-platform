import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card, EmptyState, PageHeader } from "@mengbi/ui";
import { StartChatPanel } from "./StartChatPanel";

type PublicCoach = {
  id: string;
  displayName: string;
  city: string;
  bio: string | null;
  teachingYears: number;
  level: string;
  verificationStatus: string;
  ratingScore: number;
  ratingCount: number;
  venues: Array<{
    id: string;
    includeVenueFee: boolean;
    venueFeeDescription: string | null;
    isRecommended: boolean;
    venue: {
      id: string;
      name: string;
      district: string | null;
      address: string;
    };
  }>;
  pricing: Array<{
    id: string;
    courseType: string;
    durationMinutes: number;
    price: number;
    includeVenueFee: boolean;
    description: string | null;
  }>;
};

type CoachReview = {
  id: string;
  rating: number;
  professionalismScore: number | null;
  communicationScore: number | null;
  punctualityScore: number | null;
  content: string | null;
  createdAt: string;
  student: {
    nickname: string | null;
    phone: string;
  };
};

type CoachReviewsResponse = {
  items: CoachReview[];
};

type CoachDetailPageProps = {
  params: Promise<{ id: string }>;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default async function CoachDetailPage({ params }: CoachDetailPageProps) {
  const { id } = await params;
  const [coach, reviews] = await Promise.all([fetchCoach(id), fetchCoachReviews(id)]);

  if (!coach) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link className="text-sm font-medium text-emerald-700 hover:text-emerald-900" href="/coaches">
        返回教练列表
      </Link>
      <section className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5 sm:p-6">
          <PageHeader
            description={coach.bio ?? "这位教练暂未填写个人简介，可以通过私聊进一步确认训练目标和上课安排。"}
            eyebrow={`${coach.city} · ${coach.level} 教练`}
            title={coach.displayName}
          />
          <div className="mt-6 flex flex-wrap gap-2">
            <Badge tone="emerald">已认证</Badge>
            <Badge tone="sky">可预约</Badge>
            <Badge tone="amber">{coach.ratingCount ? `${formatRating(coach.ratingScore)} 分 · ${coach.ratingCount} 条评价` : "暂无评价"}</Badge>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-lg font-semibold text-slate-950">教练名片</h2>
          <dl className="mt-4 grid gap-4">
            <DetailItem label="城市" value={coach.city} />
            <DetailItem label="教学年限" value={`${coach.teachingYears} 年`} />
            <DetailItem label="教练等级" value={coach.level} />
            <DetailItem label="评分" value={coach.ratingCount ? `${formatRating(coach.ratingScore)} 分 · ${coach.ratingCount} 条评价` : "暂无评价"} />
          </dl>
        </Card>
      </section>

      <StartChatPanel coachId={coach.id} />

      <section className="mt-8">
        <SectionTitle description="选择合适的上课地点，进入预约流程时会带入教练和场地信息。" title="授课地点" />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {coach.venues.map((coachVenue) => (
            <Card key={coachVenue.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={coachVenue.isRecommended ? "emerald" : "sky"}>{coachVenue.isRecommended ? "推荐场地" : "授课场地"}</Badge>
                    <Badge tone="slate">{coachVenue.includeVenueFee ? "含场地费" : "不含场地费"}</Badge>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-slate-950">{coachVenue.venue.name}</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{coachVenue.venue.district ?? "深圳"} · {coachVenue.venue.address}</p>
                  <p className="mt-2 text-sm text-slate-500">{coachVenue.venueFeeDescription ?? "可与教练确认场地费用安排。"}</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href={`/venues/${coachVenue.venue.id}`}>
                  <Button variant="outline">查看场地</Button>
                </Link>
                <Link href={`/orders/new?coachId=${coach.id}&venueId=${coachVenue.venue.id}`}>
                  <Button>预约课程</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <SectionTitle description="课程价格为演示数据，实际约课前可通过私聊确认。" title="课程价格" />
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {coach.pricing.map((item) => (
            <Card key={item.id} className="p-5">
              <Badge tone="emerald">{item.includeVenueFee ? "含场地费" : "不含场地费"}</Badge>
              <h3 className="mt-3 font-semibold text-slate-950">
                {courseTypeLabel(item.courseType)} · {item.durationMinutes} 分钟
              </h3>
              <p className="mt-3 text-2xl font-semibold text-slate-950">{formatPrice(item.price)}</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.description ?? "适合常规训练和技术提升。"}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <SectionTitle description="真实课程完成后，学员可以从专业度、沟通和守时等维度进行评价。" title="学员评价" />
        {"error" in reviews ? (
          <EmptyState description={reviews.error} title="评价暂时无法加载" />
        ) : reviews.items.length ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {reviews.items.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        ) : (
          <EmptyState description="完成课程后的学员评价会展示在这里。" title="暂无学员评价" />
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

function SectionTitle({ description, title }: { description: string; title: string }) {
  return (
    <div>
      <h2 className="text-xl font-semibold text-slate-950">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

function ReviewCard({ review }: { review: CoachReview }) {
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-slate-950">{review.student.nickname ?? maskPhone(review.student.phone)}</p>
          <p className="mt-1 text-xs text-slate-500">{new Date(review.createdAt).toLocaleDateString("zh-CN")}</p>
        </div>
        <Badge tone="amber">{review.rating} 分</Badge>
      </div>
      <p className="mt-4 text-sm leading-6 text-slate-700">{review.content ?? "这位学员暂未留下文字评价。"}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone="slate">专业 {review.professionalismScore ?? "-"}</Badge>
        <Badge tone="slate">沟通 {review.communicationScore ?? "-"}</Badge>
        <Badge tone="slate">守时 {review.punctualityScore ?? "-"}</Badge>
      </div>
    </Card>
  );
}

async function fetchCoach(id: string): Promise<PublicCoach | null> {
  try {
    const response = await fetch(`${apiUrl}/api/coaches/${id}`, {
      cache: "no-store"
    });

    if (response.status === 404 || !response.ok) {
      return null;
    }

    return (await response.json()) as PublicCoach;
  } catch {
    return null;
  }
}

async function fetchCoachReviews(id: string): Promise<CoachReviewsResponse | { error: string }> {
  try {
    const response = await fetch(`${apiUrl}/api/coaches/${id}/reviews`, {
      cache: "no-store"
    });

    if (!response.ok) {
      return { error: `评价加载失败：${response.status}` };
    }

    return (await response.json()) as CoachReviewsResponse;
  } catch {
    return { error: "评价加载失败，请确认 API 服务已启动。" };
  }
}

function formatPrice(price: number) {
  return `¥${(price / 100).toFixed(2)}`;
}

function formatRating(score: number) {
  return (score / 100).toFixed(1);
}

function courseTypeLabel(courseType: string) {
  if (courseType === "private_1v1") {
    return "一对一私教";
  }

  return courseType;
}

function maskPhone(phone: string) {
  if (phone.length < 7) {
    return phone;
  }

  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}
