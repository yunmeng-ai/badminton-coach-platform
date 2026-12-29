"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AuthStatus } from "../../lib/AuthStatus";
import { useAdminAuth } from "../../lib/use-admin-auth";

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
  status: "active" | "inactive";
};

type VenueListResponse = {
  items: Venue[];
  total: number;
};

type VenueForm = {
  id: string;
  name: string;
  city: string;
  district: string;
  address: string;
  latitude: string;
  longitude: string;
  openingHours: string;
  priceReference: string;
};

const emptyForm: VenueForm = {
  id: "",
  name: "",
  city: "深圳",
  district: "",
  address: "",
  latitude: "",
  longitude: "",
  openingHours: "",
  priceReference: ""
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function AdminVenuesPage() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [keyword, setKeyword] = useState("");
  const [form, setForm] = useState<VenueForm>(emptyForm);
  const [message, setMessage] = useState("");
  const { auth, ready, jsonHeaders, logout } = useAdminAuth();

  const loadVenues = useCallback(async () => {
    if (!jsonHeaders) {
      setMessage("请先登录管理后台");
      return;
    }

    if (auth?.user.role !== "admin") {
      setMessage("只有管理员可以管理场地");
      return;
    }

    const search = new URLSearchParams();
    if (keyword) {
      search.set("keyword", keyword);
    }

    const response = await fetch(`${apiUrl}/api/admin/venues?${search.toString()}`, {
      headers: jsonHeaders,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`加载失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as VenueListResponse;
    setVenues(data.items);
    setMessage(`已加载 ${data.total} 个场地`);
  }, [auth?.user.role, jsonHeaders, keyword]);

  useEffect(() => {
    if (jsonHeaders) {
      void loadVenues();
    }
  }, [jsonHeaders, loadVenues]);

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!jsonHeaders) {
      setMessage("请先登录管理后台");
      return;
    }

    const payload = {
      name: form.name,
      city: form.city || "深圳",
      district: form.district || null,
      address: form.address,
      latitude: form.latitude ? Number(form.latitude) : null,
      longitude: form.longitude ? Number(form.longitude) : null,
      openingHours: form.openingHours || null,
      priceReference: form.priceReference || null
    };

    const isEditing = Boolean(form.id);
    const response = await fetch(
      isEditing ? `${apiUrl}/api/admin/venues/${form.id}` : `${apiUrl}/api/admin/venues`,
      {
        method: isEditing ? "PUT" : "POST",
        headers: jsonHeaders,
        body: JSON.stringify(payload)
      }
    );

    if (!response.ok) {
      setMessage(`保存失败：${response.status}`);
      return;
    }

    setForm(emptyForm);
    setMessage(isEditing ? "已更新场地" : "已新增场地");
    await loadVenues();
  }

  async function inactivateVenue(id: string) {
    if (!jsonHeaders) {
      setMessage("请先登录管理后台");
      return;
    }

    const response = await fetch(`${apiUrl}/api/admin/venues/${id}/inactivate`, {
      method: "POST",
      headers: jsonHeaders
    });

    if (!response.ok) {
      setMessage(`下架失败：${response.status}`);
      return;
    }

    setMessage("已下架场地");
    await loadVenues();
  }

  function editVenue(venue: Venue) {
    setForm({
      id: venue.id,
      name: venue.name,
      city: venue.city,
      district: venue.district ?? "",
      address: venue.address,
      latitude: venue.latitude?.toString() ?? "",
      longitude: venue.longitude?.toString() ?? "",
      openingHours: venue.openingHours ?? "",
      priceReference: venue.priceReference ?? ""
    });
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="text-2xl font-semibold text-slate-950">场地管理</h1>
      <p className="mt-2 text-sm text-slate-600">维护深圳羽毛球场地资料，控制场地在学员端的展示状态。</p>

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} onLogout={logout} />
        <div className="flex gap-2">
          <input
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="按名称、地址、区域搜索"
          />
          <button className="rounded-md bg-slate-950 px-4 py-2 text-sm text-white" onClick={loadVenues}>
            查询
          </button>
        </div>
        {message ? <p className="text-sm text-slate-600">{message}</p> : null}
      </section>

      <form className="mt-8 grid gap-3 rounded-md border border-slate-200 p-4" onSubmit={submitForm}>
        <h2 className="text-lg font-semibold">{form.id ? "编辑场地" : "新增场地"}</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <input className="rounded-md border px-3 py-2" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="场地名称" />
          <input className="rounded-md border px-3 py-2" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} placeholder="城市" />
          <input className="rounded-md border px-3 py-2" value={form.district} onChange={(event) => setForm({ ...form, district: event.target.value })} placeholder="区域" />
          <input className="rounded-md border px-3 py-2" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="地址" />
          <input className="rounded-md border px-3 py-2" value={form.latitude} onChange={(event) => setForm({ ...form, latitude: event.target.value })} placeholder="纬度" />
          <input className="rounded-md border px-3 py-2" value={form.longitude} onChange={(event) => setForm({ ...form, longitude: event.target.value })} placeholder="经度" />
          <input className="rounded-md border px-3 py-2" value={form.openingHours} onChange={(event) => setForm({ ...form, openingHours: event.target.value })} placeholder="营业时间" />
          <input className="rounded-md border px-3 py-2" value={form.priceReference} onChange={(event) => setForm({ ...form, priceReference: event.target.value })} placeholder="价格参考" />
        </div>
        <div className="flex gap-2">
          <button className="rounded-md bg-emerald-700 px-4 py-2 text-sm text-white" type="submit">
            保存
          </button>
          <button className="rounded-md border px-4 py-2 text-sm" type="button" onClick={() => setForm(emptyForm)}>
            清空
          </button>
        </div>
      </form>

      <section className="mt-8 grid gap-3">
        {venues.map((venue) => (
          <article key={venue.id} className="rounded-md border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-950">{venue.name}</h3>
                <p className="mt-1 text-sm text-slate-600">{venue.district} · {venue.address}</p>
                <p className="mt-1 text-sm text-slate-600">{venue.openingHours ?? "营业时间未填"} · {venue.priceReference ?? "价格未填"}</p>
                <p className="mt-1 text-xs text-slate-500">状态：{venue.status}</p>
              </div>
              <div className="flex gap-2">
                <button className="rounded-md border px-3 py-2 text-sm" onClick={() => editVenue(venue)}>
                  编辑
                </button>
                <button className="rounded-md bg-rose-700 px-3 py-2 text-sm text-white" onClick={() => inactivateVenue(venue.id)}>
                  下架
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
