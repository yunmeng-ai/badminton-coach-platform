"use client";

import { FormEvent, useCallback, useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader, StatusBadge } from "@mengbi/ui";
import { AuthStatus } from "../../../lib/AuthStatus";
import { useWebAuth } from "../../../lib/use-web-auth";

type CoachPricing = {
  id: string;
  courseType: "private_1v1";
  durationMinutes: number;
  price: number;
  includeVenueFee: boolean;
  description: string | null;
  status: "active" | "inactive";
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function CoachPricingPage() {
  const [pricing, setPricing] = useState<CoachPricing[]>([]);
  const [message, setMessage] = useState("");
  const { auth, ready, jsonHeaders, logout } = useWebAuth();
  const [form, setForm] = useState({
    durationMinutes: "60",
    price: "30000",
    includeVenueFee: false,
    description: "",
    status: "active"
  });

  const loadPricing = useCallback(async () => {
    if (!jsonHeaders) {
      setMessage("请先以教练身份登录");
      return;
    }

    if (auth?.user.role !== "coach") {
      setMessage("只有教练可以管理课程价格");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/pricing`, {
      headers: jsonHeaders,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`价格加载失败：${response.status}`);
      return;
    }

    setPricing((await response.json()) as CoachPricing[]);
    setMessage("已加载课程价格");
  }, [auth?.user.role, jsonHeaders]);

  async function submitPricing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!jsonHeaders) {
      setMessage("请先以教练身份登录");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/pricing`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        courseType: "private_1v1",
        durationMinutes: Number(form.durationMinutes),
        price: Number(form.price),
        includeVenueFee: form.includeVenueFee,
        description: form.description || null,
        status: form.status
      })
    });

    if (!response.ok) {
      setMessage(`保存失败：${response.status}`);
      return;
    }

    setMessage("已新增课程价格");
    await loadPricing();
  }

  async function updatePricing(id: string, patch: Partial<CoachPricing>) {
    if (!jsonHeaders) {
      setMessage("请先以教练身份登录");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/pricing/${id}`, {
      method: "PUT",
      headers: jsonHeaders,
      body: JSON.stringify(patch)
    });

    if (!response.ok) {
      setMessage(`更新失败：${response.status}`);
      return;
    }

    await loadPricing();
  }

  async function removePricing(id: string) {
    if (!jsonHeaders) {
      setMessage("请先以教练身份登录");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/pricing/${id}`, {
      method: "DELETE",
      headers: jsonHeaders
    });

    if (!response.ok) {
      setMessage(`删除失败：${response.status}`);
      return;
    }

    setMessage("已设为 inactive");
    await loadPricing();
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        description="维护一对一私教课程的时长、价格和场地费说明。公开教练详情页会展示这些价格卡片，学员预约时会选择其中一项。"
        eyebrow="教练中心"
        title="课程价格管理"
      />

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} expectedRoles={["coach"]} onLogout={logout} />
        <div>
          <Button onClick={loadPricing}>刷新课程价格</Button>
        </div>
        {message ? <p className="rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <Card className="p-5">
          <h2 className="text-lg font-semibold text-slate-950">新增价格</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">当前 MVP 支持一对一私教课程。接口价格单位保持为分，页面展示会转换为元。</p>

          <form className="mt-5 grid gap-4" onSubmit={submitPricing}>
            <Field label="课程类型">
              <input className={inputClass} value="一对一私教 private_1v1" readOnly />
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="课程时长（分钟）">
                <input className={inputClass} value={form.durationMinutes} onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })} placeholder="如：60" />
              </Field>
              <Field label="价格（单位：分）">
                <input className={inputClass} value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="如：30000" />
              </Field>
            </div>
            <Field label="价格说明">
              <input className={inputClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="如：适合基础提升，含课后训练建议" />
            </Field>
            <label className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              <input checked={form.includeVenueFee} type="checkbox" onChange={(event) => setForm({ ...form, includeVenueFee: event.target.checked })} />
              价格包含场地费
            </label>
            <Field label="展示状态">
              <select className={inputClass} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="active">active</option>
                <option value="inactive">inactive</option>
              </select>
            </Field>
            <Button type="submit">保存课程价格</Button>
          </form>
        </Card>

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">价格卡片</h2>
              <p className="mt-1 text-sm text-slate-600">共加载 {pricing.length} 个课程价格</p>
            </div>
            <Badge tone="emerald">公开展示</Badge>
          </div>

          {pricing.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {pricing.map((item) => (
                <PricingCard key={item.id} item={item} onRemove={removePricing} onUpdate={updatePricing} />
              ))}
            </div>
          ) : (
            <EmptyState description="刷新后会展示已保存的课程价格，也可以先新增一个常用时长。" title="暂无课程价格" />
          )}
        </section>
      </section>
    </main>
  );
}

const inputClass = "h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none transition-colors focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100";

function Field({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <label className="grid gap-2 text-sm font-medium text-slate-700">
      <span>{label}</span>
      {children}
    </label>
  );
}

function PricingCard({
  item,
  onRemove,
  onUpdate
}: {
  item: CoachPricing;
  onRemove: (id: string) => Promise<void>;
  onUpdate: (id: string, patch: Partial<CoachPricing>) => Promise<void>;
}) {
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge tone="sky">{courseTypeLabel(item.courseType)}</Badge>
          <h3 className="mt-3 text-lg font-semibold text-slate-950">{item.durationMinutes} 分钟课程</h3>
          <p className="mt-3 text-2xl font-semibold text-slate-950">{formatPrice(item.price)}</p>
        </div>
        <StatusBadge label={item.status === "active" ? "展示中" : "已下线"} status={item.status} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone={item.includeVenueFee ? "emerald" : "amber"}>{item.includeVenueFee ? "含场地费" : "不含场地费"}</Badge>
        <Badge tone="slate">接口价：{item.price} 分</Badge>
      </div>
      <p className="mt-4 text-sm leading-6 text-slate-600">{item.description ?? "暂未填写价格说明。"}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => onUpdate(item.id, { price: item.price + 1000 })}>
          加 10 元
        </Button>
        <Button variant="outline" onClick={() => onUpdate(item.id, { status: item.status === "active" ? "inactive" : "active" })}>
          切换状态
        </Button>
        <Button className="bg-rose-700 text-white hover:bg-rose-800" variant="secondary" onClick={() => onRemove(item.id)}>
          删除
        </Button>
      </div>
    </Card>
  );
}

function formatPrice(price: number) {
  return `¥${(price / 100).toFixed(2)}`;
}

function courseTypeLabel(courseType: string) {
  if (courseType === "private_1v1") {
    return "一对一私教";
  }

  return courseType;
}
