"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AuthStatus } from "../../lib/AuthStatus";
import { useAdminAuth } from "../../lib/use-admin-auth";

type Refund = {
  id: string;
  reason: string;
  requestedAmount: number;
  approvedAmount: number | null;
  status: string;
  createdAt: string;
  applicant: {
    nickname: string | null;
    phone: string;
  };
  order: {
    orderNo: string;
    status: string;
    paymentStatus: string;
    totalAmount: number;
    coach: {
      displayName: string;
    };
    venue: {
      name: string;
    };
  };
};

type RefundListResponse = {
  items: Refund[];
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function AdminRefundsPage() {
  const [status, setStatus] = useState("");
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [message, setMessage] = useState("");
  const { auth, ready, headers, logout } = useAdminAuth();

  const loadRefunds = useCallback(async () => {
    if (!headers) {
      setMessage("请先登录管理后台");
      return;
    }

    if (auth?.user.role !== "admin") {
      setMessage("只有管理员可以查看退款");
      return;
    }

    const query = new URLSearchParams();
    if (status) {
      query.set("status", status);
    }

    const response = await fetch(`${apiUrl}/api/admin/refunds?${query.toString()}`, {
      headers,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`退款列表加载失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as RefundListResponse;
    setRefunds(data.items);
    setMessage(`已加载 ${data.items.length} 条退款申请`);
  }, [auth?.user.role, headers, status]);

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="text-2xl font-semibold text-slate-950">退款管理</h1>
      <p className="mt-2 text-sm text-slate-600">Mock 支付阶段只更新数据库状态，不调用真实支付渠道。</p>

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} onLogout={logout} />
        <select className="rounded-md border px-3 py-2 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">全部状态</option>
          <option value="pending">待处理</option>
          <option value="completed">已完成</option>
          <option value="rejected">已拒绝</option>
        </select>
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm text-white" onClick={loadRefunds}>
          加载退款列表
        </button>
        {message ? <p className="text-sm text-slate-600">{message}</p> : null}
      </section>

      <section className="mt-8 grid gap-3">
        {refunds.map((refund) => (
          <article key={refund.id} className="rounded-md border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-950">{refund.reason}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  学员：{refund.applicant.nickname ?? refund.applicant.phone} · 教练：{refund.order.coach.displayName} · 场地：{refund.order.venue.name}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  申请 {formatPrice(refund.requestedAmount)} · 批准 {refund.approvedAmount === null ? "未处理" : formatPrice(refund.approvedAmount)} · {refund.status}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  订单：{refund.order.orderNo} · {refund.order.status} / {refund.order.paymentStatus}
                </p>
              </div>
              <Link className="rounded-md border px-3 py-2 text-sm" href={`/refunds/${refund.id}`}>
                查看处理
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
