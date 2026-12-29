"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Badge, Button, Card, EmptyState, PageHeader } from "@mengbi/ui";
import { AuthStatus } from "../../../lib/AuthStatus";
import { useWebAuth } from "../../../lib/use-web-auth";

type CoachDetail = {
  id: string;
  displayName: string;
  venues: Array<{
    venue: {
      id: string;
      name: string;
      district: string | null;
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

type Order = {
  id: string;
  status: string;
  totalAmount: number;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function NewOrderPage() {
  return (
    <Suspense fallback={<p role="status">正在加载预约表单…</p>}>
      <NewOrderForm />
    </Suspense>
  );
}

function NewOrderForm() {
  const searchParams = useSearchParams();
  const coachId = searchParams.get("coachId") ?? "";
  const initialVenueId = searchParams.get("venueId") ?? "";
  const [coach, setCoach] = useState<CoachDetail | null>(null);
  const [message, setMessage] = useState("");
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const { auth, ready, jsonHeaders, logout } = useWebAuth();
  const [form, setForm] = useState({
    venueId: initialVenueId,
    pricingId: "",
    courseDate: "2026-05-01",
    startTime: "10:00",
    endTime: "11:00",
    note: ""
  });

  useEffect(() => {
    async function loadCoach() {
      if (!coachId) {
        setMessage("缺少 coachId");
        return;
      }

      const response = await fetch(`${apiUrl}/api/coaches/${coachId}`, {
        cache: "no-store"
      });

      if (!response.ok) {
        setMessage(`教练信息加载失败：${response.status}`);
        return;
      }

      const data = (await response.json()) as CoachDetail;
      setCoach(data);
      setForm((current) => ({
        ...current,
        venueId: current.venueId || data.venues[0]?.venue.id || "",
        pricingId: current.pricingId || data.pricing[0]?.id || ""
      }));
    }

    void loadCoach();
  }, [coachId]);

  const selectedPricing = useMemo(
    () => coach?.pricing.find((item) => item.id === form.pricingId) ?? null,
    [coach, form.pricingId]
  );

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!jsonHeaders) {
      setMessage("请先以学员身份登录");
      return;
    }

    if (auth?.user.role !== "student") {
      setMessage("只有学员可以创建预约订单");
      return;
    }

    const courseDate = `${form.courseDate}T00:00:00.000Z`;
    const startTime = `${form.courseDate}T${form.startTime}:00.000Z`;
    const endTime = `${form.courseDate}T${form.endTime}:00.000Z`;
    const response = await fetch(`${apiUrl}/api/orders`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        coachId,
        venueId: form.venueId,
        pricingId: form.pricingId,
        courseDate,
        startTime,
        endTime,
        note: form.note || null
      })
    });

    if (!response.ok) {
      setMessage(`创建订单失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as Order;
    setCreatedOrder(data);
    setMessage("预约订单已提交，等待教练确认");
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link className="text-sm font-medium text-emerald-700 hover:text-emerald-900" href={coachId ? `/coaches/${coachId}` : "/coaches"}>
        返回教练详情
      </Link>
      <div className="mt-6">
        <PageHeader
          description="确认教练、场地、课程价格和上课时间。提交后订单会先等待教练确认，确认后再进行 Mock 支付。"
          eyebrow="预约确认"
          title="创建预约订单"
        />
      </div>

      {!coachId ? (
        <div className="mt-6">
          <EmptyState
            action={
              <Link href="/coaches">
                <Button>返回教练列表</Button>
              </Link>
            }
            description="当前链接缺少教练信息，请从教练详情页选择授课地点后重新发起预约。"
            title="无法创建预约"
          />
        </div>
      ) : null}

      {coach ? (
        <Card className="mt-6 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Badge tone="emerald">预约教练</Badge>
              <h2 className="mt-3 text-xl font-semibold text-slate-950">{coach.displayName}</h2>
              <p className="mt-1 text-sm text-slate-600">
                当前课程：{selectedPricing ? `${selectedPricing.durationMinutes} 分钟 · ${formatPrice(selectedPricing.price)}` : "请选择课程价格"}
              </p>
            </div>
            <Badge tone="amber">待教练确认</Badge>
          </div>
        </Card>
      ) : null}

      <section className="mt-6">
        <AuthStatus auth={auth} ready={ready} expectedRoles={["student"]} onLogout={logout} />
      </section>

      {coachId ? (
        <Card className="mt-6 p-5">
          <h2 className="text-lg font-semibold text-slate-950">预约信息</h2>
          <form className="mt-4 grid gap-4" onSubmit={submitOrder}>
            <Field label="授课场地">
              <select className={inputClass} value={form.venueId} onChange={(event) => setForm({ ...form, venueId: event.target.value })}>
                {coach?.venues.map((item) => (
                  <option key={item.venue.id} value={item.venue.id}>
                    {item.venue.name} · {item.venue.district}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="课程价格">
              <select className={inputClass} value={form.pricingId} onChange={(event) => setForm({ ...form, pricingId: event.target.value })}>
                {coach?.pricing.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.durationMinutes} 分钟 · {formatPrice(item.price)}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="课程日期">
                <input className={inputClass} type="date" value={form.courseDate} onChange={(event) => setForm({ ...form, courseDate: event.target.value })} />
              </Field>
              <Field label="开始时间">
                <input className={inputClass} type="time" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} />
              </Field>
              <Field label="结束时间">
                <input className={inputClass} type="time" value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} />
              </Field>
            </div>
            <Field label="备注">
              <textarea className={`${inputClass} min-h-24 py-2`} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="可以填写训练目标、技术基础或时间偏好" />
            </Field>
            <Button type="submit">提交预约，等待教练确认</Button>
          </form>
        </Card>
      ) : null}

      {message ? <p className="mt-4 rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      {createdOrder ? (
        <Link href={`/orders/${createdOrder.id}`}>
          <Button className="mt-4" variant="outline">查看订单详情</Button>
        </Link>
      ) : null}
    </main>
  );
}

const inputClass = "h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100";

function Field({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <label className="grid gap-1 text-sm font-medium text-slate-700">
      {label}
      {children}
    </label>
  );
}

function formatPrice(price: number) {
  return `¥${(price / 100).toFixed(2)}`;
}
