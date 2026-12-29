"use client";

import { useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader, StatusBadge } from "@mengbi/ui";
import { AuthStatus } from "../../../../lib/AuthStatus";
import { useWebAuth } from "../../../../lib/use-web-auth";

type CoachApplication = {
  id: string;
  realName: string | null;
  displayName: string;
  city: string;
  teachingYears: number;
  verificationStatus: string;
  verificationRemark: string | null;
  level: string;
  status: string;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function CoachApplicationStatusPage() {
  const [application, setApplication] = useState<CoachApplication | null>(null);
  const [message, setMessage] = useState("");
  const { auth, ready, headers, logout } = useWebAuth();

  async function loadStatus() {
    if (!headers) {
      setMessage("请先以教练身份登录");
      return;
    }

    if (auth?.user.role !== "coach") {
      setMessage("只有教练可以查看审核状态");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/application`, {
      headers,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`加载失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as CoachApplication | null;
    setApplication(data);
    setMessage(data ? "已加载审核状态" : "还没有提交入驻申请");
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageHeader
        description="查看入驻申请的审核进度、管理员备注和资料展示状态。若需要补充材料，请回到入驻申请页更新后重新提交。"
        eyebrow="教练入驻"
        title="审核状态"
      />

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} expectedRoles={["coach"]} onLogout={logout} />
        <div>
          <Button onClick={loadStatus}>查询审核状态</Button>
        </div>
        {message ? <p className="rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      </section>

      {application ? (
        <section className="mt-6 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Badge tone={statusTone(application.verificationStatus)}>{statusHeadline(application.verificationStatus)}</Badge>
                <h2 className="mt-3 text-xl font-semibold text-slate-950">{application.displayName}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{statusDescription(application.verificationStatus)}</p>
              </div>
              <StatusBadge label={applicationStatusLabel(application.verificationStatus)} status={application.verificationStatus} />
            </div>
            <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">审核备注</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">{application.verificationRemark ?? "暂无备注，请等待管理员进一步处理。"}</p>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-lg font-semibold text-slate-950">申请资料</h2>
            <dl className="mt-4 grid gap-4 md:grid-cols-2">
              <StatusItem label="真实姓名" value={application.realName ?? "未填写"} />
              <StatusItem label="展示名称" value={application.displayName} />
              <StatusItem label="城市" value={application.city} />
              <StatusItem label="教学年限" value={`${application.teachingYears} 年`} />
              <StatusItem label="教练等级" value={application.level} />
              <div>
                <dt className="text-xs font-medium text-slate-500">资料状态</dt>
                <dd className="mt-1">
                  <StatusBadge label={profileStatusLabel(application.status)} status={application.status} />
                </dd>
              </div>
            </dl>
          </Card>
        </section>
      ) : (
        <div className="mt-6">
          <EmptyState description="点击查询审核状态后，会显示你的入驻申请进度和管理员备注。" title="尚未加载审核状态" />
        </div>
      )}
    </main>
  );
}

function StatusItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm leading-6 text-slate-900">{value}</dd>
    </div>
  );
}

function applicationStatusLabel(status: string) {
  const labels: Record<string, string> = {
    pending: "待审核",
    approved: "已通过",
    rejected: "未通过",
    need_more_info: "需补充材料"
  };

  return labels[status] ?? status;
}

function profileStatusLabel(status: string) {
  const labels: Record<string, string> = {
    active: "已上线",
    inactive: "未上线"
  };

  return labels[status] ?? status;
}

function statusHeadline(status: string) {
  const labels: Record<string, string> = {
    pending: "资料已提交",
    approved: "审核已通过",
    rejected: "审核未通过",
    need_more_info: "需要补充材料"
  };

  return labels[status] ?? "审核状态";
}

function statusDescription(status: string) {
  const descriptions: Record<string, string> = {
    pending: "管理员正在核对你的身份和教学材料，通过后即可继续完善授课地点与课程价格。",
    approved: "你的教练资料已通过审核，可以维护授课地点、课程价格，并开始接收学员预约。",
    rejected: "当前申请未通过，请根据审核备注调整材料后再提交。",
    need_more_info: "管理员需要更多信息，请补充材料说明或材料链接后重新提交。"
  };

  return descriptions[status] ?? "请根据管理员备注处理后续入驻事项。";
}

function statusTone(status: string): "amber" | "emerald" | "rose" | "slate" {
  if (status === "approved") {
    return "emerald";
  }

  if (status === "rejected") {
    return "rose";
  }

  if (status === "pending" || status === "need_more_info") {
    return "amber";
  }

  return "slate";
}
