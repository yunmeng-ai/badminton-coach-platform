"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AuthStatus } from "../../lib/AuthStatus";
import { useAdminAuth } from "../../lib/use-admin-auth";

type Order = {
  id: string;
  orderNo: string;
  status: string;
  paymentStatus: string;
  startTime: string;
  endTime: string;
  totalAmount: number;
  student: {
    phone: string;
    nickname: string | null;
  };
  coach: {
    realName: string | null;
    displayName: string;
  };
  venue: {
    name: string;
    district: string | null;
  };
  createdAt: string;
};

type OrderListResponse = {
  items: Order[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function AdminOrdersPage() {
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [keyword, setKeyword] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState("1");
  const [orders, setOrders] = useState<Order[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pageSize: 20, totalPages: 0 });
  const [message, setMessage] = useState("");
  const { auth, ready, headers, logout } = useAdminAuth();

  const loadOrders = useCallback(async () => {
    if (!headers) {
      setMessage("请先登录管理后台");
      return;
    }

    if (auth?.user.role !== "admin") {
      setMessage("只有管理员可以查看订单后台");
      return;
    }

    const query = new URLSearchParams();
    if (status) {
      query.set("status", status);
    }
    if (paymentStatus) {
      query.set("paymentStatus", paymentStatus);
    }
    if (keyword) {
      query.set("keyword", keyword);
    }
    if (dateFrom) {
      query.set("dateFrom", dateFrom);
    }
    if (dateTo) {
      query.set("dateTo", dateTo);
    }
    query.set("page", page || "1");
    query.set("pageSize", "20");

    const response = await fetch(`${apiUrl}/api/admin/orders?${query.toString()}`, {
      headers,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`订单列表加载失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as OrderListResponse;
    setOrders(data.items);
    setMeta({
      total: data.total,
      page: data.page,
      pageSize: data.pageSize,
      totalPages: data.totalPages
    });
    setMessage(`已加载 ${data.total} 个订单`);
  }, [auth?.user.role, dateFrom, dateTo, headers, keyword, page, paymentStatus, status]);

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <Link className="text-sm text-slate-600 underline" href="/">
        返回看板
      </Link>
      <h1 className="mt-6 text-2xl font-semibold text-slate-950">订单后台</h1>
      <p className="mt-2 text-sm text-slate-600">管理员只读查看订单，不提供状态、金额、支付、退款或评价修改操作。</p>

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} onLogout={logout} />
        <div className="grid gap-3 md:grid-cols-3">
          <select className="rounded-md border px-3 py-2 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">全部订单状态</option>
            <option value="pending_coach_confirm">待教练确认</option>
            <option value="pending_payment">待支付</option>
            <option value="scheduled">已预约</option>
            <option value="completed">已完成</option>
            <option value="cancelled">已取消</option>
            <option value="refunding">退款中</option>
            <option value="refunded">已退款</option>
            <option value="dispute">纠纷中</option>
          </select>
          <select className="rounded-md border px-3 py-2 text-sm" value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)}>
            <option value="">全部支付状态</option>
            <option value="unpaid">未支付</option>
            <option value="mock_paid">Mock 已支付</option>
            <option value="partial_refunded">部分退款</option>
            <option value="refunded">已退款</option>
          </select>
          <input className="rounded-md border px-3 py-2 text-sm" value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="订单号、学员、教练、场地" />
          <input className="rounded-md border px-3 py-2 text-sm" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
          <input className="rounded-md border px-3 py-2 text-sm" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
          <input className="rounded-md border px-3 py-2 text-sm" value={page} onChange={(event) => setPage(event.target.value)} placeholder="页码" />
        </div>
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm text-white" onClick={loadOrders}>
          查询订单
        </button>
        {message ? <p className="text-sm text-slate-600">{message}</p> : null}
      </section>

      <section className="mt-8 grid gap-3">
        <p className="text-sm text-slate-600">
          第 {meta.page} / {Math.max(meta.totalPages, 1)} 页 · 每页 {meta.pageSize} 条
        </p>
        {orders.map((order) => (
          <article key={order.id} className="rounded-md border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-950">{order.orderNo}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  学员：{order.student.nickname ?? order.student.phone} · 教练：{order.coach.displayName} · 场地：{order.venue.name}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {formatPrice(order.totalAmount)} · {order.status} / {order.paymentStatus}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  课程：{new Date(order.startTime).toLocaleString()} - {new Date(order.endTime).toLocaleString()}
                </p>
              </div>
              <Link className="rounded-md border px-3 py-2 text-sm" href={`/orders/${order.id}`}>
                查看详情
              </Link>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

function formatPrice(price: number) {
  return `${(price / 100).toFixed(2)} 元`;
}
