"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader, StatusBadge } from "@mengbi/ui";
import { AuthStatus } from "../../lib/AuthStatus";
import { useWebAuth } from "../../lib/use-web-auth";

type Order = {
  id: string;
  orderNo: string;
  status: string;
  totalAmount: number;
  courseDate: string;
  startTime: string;
  endTime: string;
  paymentStatus?: string;
  coach: {
    displayName: string;
  };
  venue: {
    name: string;
  };
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function StudentOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState("");
  const { auth, ready, headers, logout } = useWebAuth();

  const loadOrders = useCallback(async () => {
    if (!headers) {
      setMessage("请先以学员身份登录");
      return;
    }

    if (auth?.user.role !== "student") {
      setMessage("只有学员可以查看学员订单");
      return;
    }

    const response = await fetch(`${apiUrl}/api/orders`, {
      headers,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`订单加载失败：${response.status}`);
      return;
    }

    setOrders((await response.json()) as Order[]);
    setMessage("已加载订单");
  }, [auth?.user.role, headers]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        description="查看预约状态、支付状态和课程安排。已预约订单可以申请退款，已完成订单可以提交评价。"
        eyebrow="学员订单"
        title="我的预约订单"
      />
      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} expectedRoles={["student"]} onLogout={logout} />
        <div>
          <Button onClick={loadOrders}>刷新订单</Button>
        </div>
        {message ? <p className="rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      </section>

      <section className="mt-8">
        {orders.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        ) : (
          <EmptyState description="刷新后会展示你的预约订单，也可以先从教练详情页发起预约。" title="暂无预约订单" />
        )}
      </section>
    </main>
  );
}

function OrderCard({ order }: { order: Order }) {
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">{order.orderNo}</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-950">{order.coach.displayName}</h2>
          <p className="mt-1 text-sm text-slate-600">{order.venue.name}</p>
        </div>
        <StatusBadge label={statusLabel(order.status)} status={order.status} />
      </div>
      <div className="mt-4 grid gap-2 text-sm text-slate-600">
        <p>上课时间：{new Date(order.startTime).toLocaleString()}</p>
        <p>订单金额：<span className="font-medium text-slate-950">{formatPrice(order.totalAmount)}</span></p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {order.paymentStatus ? <Badge tone="sky">{paymentStatusLabel(order.paymentStatus)}</Badge> : null}
        {order.status === "scheduled" ? <Badge tone="amber">可申请退款</Badge> : null}
        {order.status === "completed" ? <Badge tone="emerald">可评价</Badge> : null}
      </div>
      <Link href={`/orders/${order.id}`}>
        <Button className="mt-5" variant="outline">查看订单详情</Button>
      </Link>
    </Card>
  );
}

function formatPrice(price: number) {
  return `¥${(price / 100).toFixed(2)}`;
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    pending_coach_confirm: "待教练确认",
    pending_payment: "待支付",
    scheduled: "已预约",
    completed: "已完成",
    refunding: "退款中",
    refunded: "已退款",
    cancelled: "已取消"
  };

  return labels[status] ?? status;
}

function paymentStatusLabel(status: string) {
  const labels: Record<string, string> = {
    unpaid: "未支付",
    mock_paid: "Mock 已支付",
    refunded: "已退款",
    partial_refunded: "部分退款"
  };

  return labels[status] ?? status;
}
