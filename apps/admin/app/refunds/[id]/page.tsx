"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AuthStatus } from "../../../lib/AuthStatus";
import { useAdminAuth } from "../../../lib/use-admin-auth";

type Refund = {
  id: string;
  reason: string;
  description: string | null;
  requestedAmount: number;
  approvedAmount: number | null;
  status: string;
  adminRemark: string | null;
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
      address: string;
    };
  };
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function AdminRefundDetailPage() {
  const params = useParams<{ id: string }>();
  const [refund, setRefund] = useState<Refund | null>(null);
  const [approvedAmount, setApprovedAmount] = useState("");
  const [remark, setRemark] = useState("");
  const [message, setMessage] = useState("");
  const { auth, ready, jsonHeaders, logout } = useAdminAuth();

  async function loadRefund() {
    if (!jsonHeaders) {
      setMessage("请先登录管理后台");
      return;
    }

    if (auth?.user.role !== "admin") {
      setMessage("只有管理员可以查看退款详情");
      return;
    }

    const response = await fetch(`${apiUrl}/api/admin/refunds/${params.id}`, {
      headers: jsonHeaders,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`退款详情加载失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as Refund;
    setRefund(data);
    setApprovedAmount(data.requestedAmount.toString());
    setRemark(data.adminRemark ?? "");
    setMessage("已加载退款详情");
  }

  async function review(action: "approve" | "reject") {
    if (!jsonHeaders) {
      setMessage("请先登录管理后台");
      return;
    }

    const response = await fetch(`${apiUrl}/api/admin/refunds/${params.id}/${action}`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(
        action === "approve"
          ? {
              approvedAmount: approvedAmount ? Number(approvedAmount) : undefined,
              remark: remark || null
            }
          : {
              remark: remark || null
            }
      )
    });

    if (!response.ok) {
      setMessage(`处理失败：${response.status}`);
      return;
    }

    setRefund((await response.json()) as Refund);
    setMessage("退款处理已保存");
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <Link className="text-sm text-slate-600 underline" href="/refunds">
        返回退款列表
      </Link>
      <h1 className="mt-6 text-2xl font-semibold text-slate-950">退款详情</h1>

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} onLogout={logout} />
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm text-white" onClick={loadRefund}>
          加载退款详情
        </button>
        {message ? <p className="text-sm text-slate-600">{message}</p> : null}
      </section>

      {refund ? (
        <>
          <dl className="mt-6 grid gap-4 rounded-md border border-slate-200 bg-white p-4">
            <DetailItem label="退款状态" value={refund.status} />
            <DetailItem label="订单号" value={refund.order.orderNo} />
            <DetailItem label="订单状态" value={`${refund.order.status} / ${refund.order.paymentStatus}`} />
            <DetailItem label="学员" value={refund.applicant.nickname ?? refund.applicant.phone} />
            <DetailItem label="教练" value={refund.order.coach.displayName} />
            <DetailItem label="场地" value={`${refund.order.venue.name} · ${refund.order.venue.address}`} />
            <DetailItem label="订单金额" value={formatPrice(refund.order.totalAmount)} />
            <DetailItem label="申请金额" value={formatPrice(refund.requestedAmount)} />
            <DetailItem label="批准金额" value={refund.approvedAmount === null ? "未处理" : formatPrice(refund.approvedAmount)} />
            <DetailItem label="退款原因" value={refund.reason} />
            <DetailItem label="退款说明" value={refund.description ?? "无"} />
            <DetailItem label="管理员备注" value={refund.adminRemark ?? "无"} />
          </dl>

          {refund.status === "pending" ? (
            <section className="mt-6 grid gap-3 rounded-md border border-slate-200 bg-white p-4">
              <input className="rounded-md border px-3 py-2 text-sm" value={approvedAmount} onChange={(event) => setApprovedAmount(event.target.value)} placeholder="批准退款金额，单位分" />
              <textarea className="min-h-24 rounded-md border px-3 py-2 text-sm" value={remark} onChange={(event) => setRemark(event.target.value)} placeholder="处理备注" />
              <div className="flex flex-wrap gap-2">
                <button className="rounded-md bg-emerald-700 px-4 py-2 text-sm text-white" onClick={() => review("approve")}>
                  同意退款
                </button>
                <button className="rounded-md bg-rose-700 px-4 py-2 text-sm text-white" onClick={() => review("reject")}>
                  拒绝退款
                </button>
              </div>
              <p className="text-xs text-slate-500">批准金额小于订单实付金额时按部分退款处理。</p>
            </section>
          ) : null}
        </>
      ) : null}
    </main>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900">{value}</dd>
    </div>
  );
}

function formatPrice(price: number) {
  return `${(price / 100).toFixed(2)} 元`;
}
