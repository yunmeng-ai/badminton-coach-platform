"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader, StatusBadge } from "@mengbi/ui";
import { AuthStatus } from "../../../../lib/AuthStatus";
import { useWebAuth } from "../../../../lib/use-web-auth";

type Order = {
  id: string;
  orderNo: string;
  status: string;
  paymentStatus: string;
  startTime: string;
  endTime: string;
  totalAmount: number;
  coachIncome: number;
  note: string | null;
  student: {
    nickname: string | null;
    phone: string;
  };
  venue: {
    name: string;
    address: string;
  };
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function CoachOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState("");
  const { auth, ready, headers, logout } = useWebAuth();

  async function loadOrder() {
    if (!headers) {
      setMessage("请先以教练身份登录");
      return;
    }

    if (auth?.user.role !== "coach") {
      setMessage("只有教练可以查看教练订单详情");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/orders/${params.id}`, {
      headers,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`订单加载失败：${response.status}`);
      return;
    }

    setOrder((await response.json()) as Order);
    setMessage("已加载订单详情");
  }

  async function review(action: "accept" | "reject" | "complete") {
    if (!headers) {
      setMessage("请先以教练身份登录");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/orders/${params.id}/${action}`, {
      method: "POST",
      headers
    });

    if (!response.ok) {
      setMessage(`操作失败：${response.status}`);
      return;
    }

    setOrder((await response.json()) as Order);
    setMessage("订单状态已更新");
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link className="text-sm font-medium text-emerald-700 hover:text-emerald-900" href="/coach/orders">
        返回教练订单
      </Link>
      <div className="mt-6">
        <PageHeader
          description="核对学员、场地、上课时间和收入信息，并按订单状态完成接单、拒绝或确认完成。"
          eyebrow="教练工作台"
          title="订单详情"
        />
      </div>

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} expectedRoles={["coach"]} onLogout={logout} />
        <div>
          <Button onClick={loadOrder}>刷新订单详情</Button>
        </div>
        {message ? <p className="rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      </section>

      {order ? (
        <>
          <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.8fr]">
            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">{order.orderNo}</p>
                  <h2 className="mt-1 text-xl font-semibold text-slate-950">{order.student.nickname ?? maskPhone(order.student.phone)}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">学员预约的课程需要按当前状态处理，避免影响后续支付和上课安排。</p>
                </div>
                <StatusBadge label={statusLabel(order.status)} status={order.status} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone="sky">{paymentStatusLabel(order.paymentStatus)}</Badge>
                {order.status === "pending_coach_confirm" ? <Badge tone="amber">待确认是否接单</Badge> : null}
                {order.status === "scheduled" ? <Badge tone="emerald">已预约，课后可确认完成</Badge> : null}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-lg font-semibold text-slate-950">金额信息</h2>
              <dl className="mt-4 grid gap-4">
                <DetailItem label="订单金额" value={formatPrice(order.totalAmount)} />
                <DetailItem label="预计教练收入" value={formatPrice(order.coachIncome)} />
              </dl>
            </Card>
          </section>

          <section className="mt-6 grid gap-6 lg:grid-cols-3">
            <InfoSection title="学员信息">
              <DetailItem label="学员" value={order.student.nickname ?? maskPhone(order.student.phone)} />
              <DetailItem label="联系电话" value={maskPhone(order.student.phone)} />
            </InfoSection>

            <InfoSection title="场地信息">
              <DetailItem label="场地" value={order.venue.name} />
              <DetailItem label="地址" value={order.venue.address} />
            </InfoSection>

            <InfoSection title="上课安排">
              <DetailItem label="开始时间" value={new Date(order.startTime).toLocaleString()} />
              <DetailItem label="结束时间" value={new Date(order.endTime).toLocaleString()} />
              <DetailItem label="学员备注" value={order.note ?? "暂无备注"} />
            </InfoSection>
          </section>

          {order.status === "pending_coach_confirm" ? (
            <Card className="mt-6 p-5">
              <h2 className="text-lg font-semibold text-slate-950">接单处理</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">确认后订单会进入待支付；拒绝后订单会取消。请先核对时间与场地是否可安排。</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => review("accept")}>确认订单</Button>
                <Button variant="outline" onClick={() => review("reject")}>
                  拒绝订单
                </Button>
              </div>
            </Card>
          ) : null}

          {order.status === "scheduled" ? (
            <Card className="mt-6 p-5">
              <h2 className="text-lg font-semibold text-slate-950">课程完成确认</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">仅已预约 / 待上课的订单可以确认完成。确认后学员可以提交评价。</p>
              <Button className="mt-4" onClick={() => review("complete")}>
                确认课程完成
              </Button>
            </Card>
          ) : null}

          {order.status !== "pending_coach_confirm" && order.status !== "scheduled" ? (
            <Card className="mt-6 p-5">
              <h2 className="text-lg font-semibold text-slate-950">当前无需操作</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">该订单当前状态不需要教练处理，可返回订单列表继续查看其他预约。</p>
            </Card>
          ) : null}
        </>
      ) : (
        <div className="mt-6">
          <EmptyState description="点击刷新订单详情后，会展示学员、场地、时间、金额和可执行操作。" title="尚未加载订单详情" />
        </div>
      )}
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

function InfoSection({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <Card className="p-5">
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
      <dl className="mt-4 grid gap-4">{children}</dl>
    </Card>
  );
}

function maskPhone(phone: string) {
  if (phone.length < 7) {
    return phone;
  }

  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}

function formatPrice(price: number) {
  return `¥${(price / 100).toFixed(2)}`;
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

function paymentStatusLabel(status: string) {
  const labels: Record<string, string> = {
    unpaid: "未支付",
    mock_paid: "Mock 已支付",
    refunded: "已退款",
    partial_refunded: "部分退款"
  };

  return labels[status] ?? status;
}
