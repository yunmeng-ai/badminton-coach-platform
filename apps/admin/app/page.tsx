"use client";

import { Badge, Button, Card, PageHeader, StatCard } from "@mengbi/ui";
import type { ReactNode } from "react";
import { useState } from "react";
import { AuthStatus } from "../lib/AuthStatus";
import { useAdminAuth } from "../lib/use-admin-auth";

type DashboardSummary = {
  registeredStudentCount: number;
  registeredCoachCount: number;
  approvedCoachCount: number;
  pendingCoachCount: number;
  activeVenueCount: number;
  totalOrderCount: number;
  pendingCoachConfirmOrderCount: number;
  pendingPaymentOrderCount: number;
  scheduledOrderCount: number;
  completedOrderCount: number;
  refundingOrderCount: number;
  refundedOrderCount: number;
  gmv: number;
  mockPaidAmount: number;
  averageCoachRating: number;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [message, setMessage] = useState("");
  const { auth, ready, headers, logout } = useAdminAuth();

  async function loadDashboard() {
    if (!headers) {
      setMessage("请先登录管理后台");
      return;
    }

    if (auth?.user.role !== "admin") {
      setMessage("只有管理员可以查看数据看板");
      return;
    }

    const response = await fetch(`${apiUrl}/api/admin/dashboard`, {
      headers,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`看板加载失败：${response.status}`);
      return;
    }

    setSummary((await response.json()) as DashboardSummary);
    setMessage("已加载基础数据看板");
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        actions={
          <Button variant="secondary" onClick={loadDashboard}>
            刷新看板
          </Button>
        }
        description="汇总用户、教练、场地、订单、GMV、退款和评分数据，帮助运营方快速掌握平台当前状态。"
        eyebrow="运营后台"
        tone="sky"
        title="运营数据看板"
      />

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} onLogout={logout} />
        {message ? <p className="rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      </section>

      {summary ? (
        <div className="mt-8 grid gap-6">
          <DashboardGroup description="关注平台基础用户和供给规模。" title="用户和供给">
            <StatCard accent={<Badge tone="emerald">学员</Badge>} label="注册学员" value={summary.registeredStudentCount.toString()} />
            <StatCard accent={<Badge tone="sky">教练</Badge>} label="注册教练" value={summary.registeredCoachCount.toString()} />
            <StatCard accent={<Badge tone="emerald">已通过</Badge>} label="已审核教练" value={summary.approvedCoachCount.toString()} />
            <StatCard accent={<Badge tone="amber">待处理</Badge>} label="待审核教练" value={summary.pendingCoachCount.toString()} />
            <StatCard accent={<Badge tone="emerald">active</Badge>} label="上线场地" value={summary.activeVenueCount.toString()} />
          </DashboardGroup>

          <DashboardGroup description="跟踪预约订单从确认到完成的状态分布。" title="订单交易">
            <StatCard label="订单总数" value={summary.totalOrderCount.toString()} />
            <StatCard label="待教练确认" value={summary.pendingCoachConfirmOrderCount.toString()} />
            <StatCard label="待支付" value={summary.pendingPaymentOrderCount.toString()} />
            <StatCard label="已预约" value={summary.scheduledOrderCount.toString()} />
            <StatCard label="已完成" value={summary.completedOrderCount.toString()} />
          </DashboardGroup>

          <DashboardGroup description="展示演示支付和退款处理结果。" title="支付退款">
            <StatCard label="GMV" value={formatPrice(summary.gmv)} />
            <StatCard label="Mock 支付金额" value={formatPrice(summary.mockPaidAmount)} />
            <StatCard label="退款中订单" value={summary.refundingOrderCount.toString()} />
            <StatCard label="已退款订单" value={summary.refundedOrderCount.toString()} />
          </DashboardGroup>

          <DashboardGroup description="观察教练服务质量的基础反馈。" title="服务质量">
            <StatCard label="平均教练评分" value={summary.averageCoachRating ? summary.averageCoachRating.toFixed(2) : "暂无"} />
          </DashboardGroup>
        </div>
      ) : null}
    </main>
  );
}

function DashboardGroup({ children, description, title }: { children: ReactNode; description: string; title: string }) {
  return (
    <Card className="p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
    </Card>
  );
}

function formatPrice(price: number) {
  return `${(price / 100).toFixed(2)} 元`;
}
