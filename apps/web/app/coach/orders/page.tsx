"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader, StatusBadge } from "@mengbi/ui";
import { AuthStatus } from "../../../lib/AuthStatus";
import { useWebAuth } from "../../../lib/use-web-auth";

type Order = {
  id: string;
  orderNo: string;
  status: string;
  totalAmount: number;
  startTime: string;
  student: {
    nickname: string | null;
    phone: string;
  };
  venue: {
    name: string;
  };
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function CoachOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState("");
  const { auth, ready, headers, logout } = useWebAuth();
  const pendingConfirmCount = orders.filter((order) => order.status === "pending_coach_confirm").length;
  const scheduledCount = orders.filter((order) => order.status === "scheduled").length;

  const loadOrders = useCallback(async () => {
    if (!headers) {
      setMessage("请先以教练身份登录");
      return;
    }

    if (auth?.user.role !== "coach") {
      setMessage("只有教练可以查看教练订单");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/orders`, {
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
        description="集中查看学员预约、待确认订单和即将完成的课程。优先处理待确认与已预约课程，保持排课节奏清晰。"
        eyebrow="教练工作台"
        title="订单处理"
      />
      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} expectedRoles={["coach"]} onLogout={logout} />
        <div>
          <Button onClick={loadOrders}>刷新教练订单</Button>
        </div>
        {message ? <p className="rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        <WorkbenchCard description="需要尽快确认是否接单" label="待确认" tone="amber" value={`${pendingConfirmCount} 单`} />
        <WorkbenchCard description="已预约，课后可确认完成" label="待完成" tone="sky" value={`${scheduledCount} 单`} />
        <WorkbenchCard description="当前加载到的教练订单" label="全部订单" tone="emerald" value={`${orders.length} 单`} />
      </section>

      <section className="mt-8">
        {orders.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        ) : (
          <EmptyState description="点击刷新教练订单后，会展示需要处理的预约和课程进度。" title="暂无教练订单" />
        )}
      </section>
    </main>
  );
}

function WorkbenchCard({ description, label, tone, value }: { description: string; label: string; tone: "amber" | "emerald" | "sky"; value: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
        </div>
        <Badge tone={tone}>{label}</Badge>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">{description}</p>
    </Card>
  );
}

function OrderCard({ order }: { order: Order }) {
  const isPriority = order.status === "pending_coach_confirm" || order.status === "scheduled";

  return (
    <Card className={`h-full p-5 ${isPriority ? "border-emerald-200 bg-emerald-50/40" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">{order.orderNo}</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-950">{order.student.nickname ?? maskPhone(order.student.phone)}</h2>
          <p className="mt-1 text-sm text-slate-600">{order.venue.name}</p>
        </div>
        <StatusBadge label={statusLabel(order.status)} status={order.status} />
      </div>
      <div className="mt-4 grid gap-2 text-sm text-slate-600">
        <p>上课时间：{new Date(order.startTime).toLocaleString()}</p>
        <p>
          订单金额：<span className="font-medium text-slate-950">{formatPrice(order.totalAmount)}</span>
        </p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {order.status === "pending_coach_confirm" ? <Badge tone="amber">请确认是否接单</Badge> : null}
        {order.status === "scheduled" ? <Badge tone="sky">课后确认完成</Badge> : null}
      </div>
      <Link href={`/coach/orders/${order.id}`}>
        <Button className="mt-5" variant={isPriority ? "primary" : "outline"}>
          查看处理
        </Button>
      </Link>
    </Card>
  );
}

function maskPhone(phone: string) {
  if (phone.length < 7) {
    return phone;
  }

  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    pending_coach_confirm: "待确认",
    pending_payment: "待学员支付",
    scheduled: "待完成",
    completed: "已完成",
    refunding: "退款中",
    refunded: "已退款",
    cancelled: "已取消"
  };

  return labels[status] ?? status;
}

function formatPrice(price: number) {
  return `¥${(price / 100).toFixed(2)}`;
}
