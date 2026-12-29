"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader, StatusBadge } from "@mengbi/ui";
import { AuthStatus } from "../../../lib/AuthStatus";
import { useWebAuth } from "../../../lib/use-web-auth";

type Venue = {
  id: string;
  name: string;
  district: string | null;
  address: string;
};

type CoachVenue = {
  id: string;
  venueId: string;
  venue: Venue;
  includeVenueFee: boolean;
  venueFeeDescription: string | null;
  isRecommended: boolean;
  status: "active" | "inactive";
};

type VenueListResponse = {
  items: Venue[];
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function CoachVenuesPage() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [coachVenues, setCoachVenues] = useState<CoachVenue[]>([]);
  const [message, setMessage] = useState("");
  const { auth, ready, jsonHeaders, logout } = useWebAuth();
  const [form, setForm] = useState({
    venueId: "",
    includeVenueFee: false,
    venueFeeDescription: "",
    isRecommended: false,
    status: "active"
  });

  useEffect(() => {
    async function loadVenues() {
      const response = await fetch(`${apiUrl}/api/venues?city=深圳&pageSize=100`, {
        cache: "no-store"
      });

      if (!response.ok) {
        setMessage(`深圳场地加载失败：${response.status}`);
        return;
      }

      const data = (await response.json()) as VenueListResponse;
      setVenues(data.items);
      setForm((current) => ({
        ...current,
        venueId: current.venueId || data.items[0]?.id || ""
      }));
    }

    void loadVenues();
  }, []);

  const loadCoachVenues = useCallback(async () => {
    if (!jsonHeaders) {
      setMessage("请先以教练身份登录");
      return;
    }

    if (auth?.user.role !== "coach") {
      setMessage("只有教练可以管理授课地点");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/venues`, {
      headers: jsonHeaders,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`授课地点加载失败：${response.status}`);
      return;
    }

    setCoachVenues((await response.json()) as CoachVenue[]);
    setMessage("已加载授课地点");
  }, [auth?.user.role, jsonHeaders]);

  async function submitVenue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!jsonHeaders) {
      setMessage("请先以教练身份登录");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/venues`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        venueId: form.venueId,
        includeVenueFee: form.includeVenueFee,
        venueFeeDescription: form.venueFeeDescription || null,
        isRecommended: form.isRecommended,
        status: form.status
      })
    });

    if (!response.ok) {
      setMessage(`保存失败：${response.status}`);
      return;
    }

    setMessage("已保存授课地点");
    await loadCoachVenues();
  }

  async function updateCoachVenue(id: string, patch: Partial<CoachVenue>) {
    if (!jsonHeaders) {
      setMessage("请先以教练身份登录");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/venues/${id}`, {
      method: "PUT",
      headers: jsonHeaders,
      body: JSON.stringify(patch)
    });

    if (!response.ok) {
      setMessage(`更新失败：${response.status}`);
      return;
    }

    await loadCoachVenues();
  }

  async function removeCoachVenue(id: string) {
    if (!jsonHeaders) {
      setMessage("请先以教练身份登录");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/venues/${id}`, {
      method: "DELETE",
      headers: jsonHeaders
    });

    if (!response.ok) {
      setMessage(`删除失败：${response.status}`);
      return;
    }

    setMessage("已设为 inactive");
    await loadCoachVenues();
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        description="维护可授课的深圳场地、场地费说明和推荐展示。学员在公开教练详情页会看到这些授课地点。"
        eyebrow="教练中心"
        title="授课地点管理"
      />

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} expectedRoles={["coach"]} onLogout={logout} />
        <div>
          <Button onClick={loadCoachVenues}>刷新授课地点</Button>
        </div>
        {message ? <p className="rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card className="p-5">
          <h2 className="text-lg font-semibold text-slate-950">新增授课地点</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">选择你可以稳定授课的场地，并说明场地费是否包含在课程价格中。</p>

          <form className="mt-5 grid gap-4" onSubmit={submitVenue}>
            <Field label="授课场地">
              <select className={inputClass} value={form.venueId} onChange={(event) => setForm({ ...form, venueId: event.target.value })}>
                {venues.map((venue) => (
                  <option key={venue.id} value={venue.id}>
                    {venue.name} · {venue.district ?? "深圳"}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="场地费说明">
              <input
                className={inputClass}
                value={form.venueFeeDescription}
                onChange={(event) => setForm({ ...form, venueFeeDescription: event.target.value })}
                placeholder="如：课程价已含场地费，或需学员现场自理"
              />
            </Field>
            <div className="grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-4">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input checked={form.includeVenueFee} type="checkbox" onChange={(event) => setForm({ ...form, includeVenueFee: event.target.checked })} />
                课程价格包含场地费
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input checked={form.isRecommended} type="checkbox" onChange={(event) => setForm({ ...form, isRecommended: event.target.checked })} />
                推荐该场地
              </label>
            </div>
            <Field label="展示状态">
              <select className={inputClass} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="active">active</option>
                <option value="inactive">inactive</option>
              </select>
            </Field>
            <Button type="submit">保存授课地点</Button>
          </form>
        </Card>

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">我的授课地点</h2>
              <p className="mt-1 text-sm text-slate-600">共加载 {coachVenues.length} 个地点</p>
            </div>
            <Badge tone="emerald">场地卡片</Badge>
          </div>

          {coachVenues.length ? (
            <div className="grid gap-4">
              {coachVenues.map((coachVenue) => (
                <CoachVenueCard key={coachVenue.id} coachVenue={coachVenue} onRemove={removeCoachVenue} onUpdate={updateCoachVenue} />
              ))}
            </div>
          ) : (
            <EmptyState description="刷新后会展示已保存的授课地点，也可以先从左侧新增一个常用场地。" title="暂无授课地点" />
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

function CoachVenueCard({
  coachVenue,
  onRemove,
  onUpdate
}: {
  coachVenue: CoachVenue;
  onRemove: (id: string) => Promise<void>;
  onUpdate: (id: string, patch: Partial<CoachVenue>) => Promise<void>;
}) {
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge label={coachVenue.status === "active" ? "展示中" : "已下线"} status={coachVenue.status} />
            {coachVenue.isRecommended ? <Badge tone="emerald">推荐场地</Badge> : <Badge tone="slate">普通场地</Badge>}
            <Badge tone={coachVenue.includeVenueFee ? "sky" : "amber"}>{coachVenue.includeVenueFee ? "含场地费" : "不含场地费"}</Badge>
          </div>
          <h3 className="mt-3 text-lg font-semibold text-slate-950">{coachVenue.venue.name}</h3>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            {coachVenue.venue.district ?? "深圳"} · {coachVenue.venue.address}
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-600">场地费说明：{coachVenue.venueFeeDescription ?? "暂未填写说明"}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => onUpdate(coachVenue.id, { isRecommended: !coachVenue.isRecommended })}>
          切换推荐
        </Button>
        <Button variant="outline" onClick={() => onUpdate(coachVenue.id, { status: coachVenue.status === "active" ? "inactive" : "active" })}>
          切换状态
        </Button>
        <Button className="bg-rose-700 text-white hover:bg-rose-800" variant="secondary" onClick={() => onRemove(coachVenue.id)}>
          删除
        </Button>
      </div>
    </Card>
  );
}
