"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AuthStatus } from "../../../../lib/AuthStatus";
import { useAdminAuth } from "../../../../lib/use-admin-auth";

type Certification = {
  id: string;
  certType: string;
  title: string;
  description: string | null;
  fileUrl: string;
  status: string;
};

type CoachApplication = {
  id: string;
  realName: string | null;
  displayName: string;
  city: string;
  teachingYears: number;
  bio: string | null;
  verificationStatus: string;
  verificationRemark: string | null;
  level: string;
  status: string;
  certifications: Certification[];
  user: {
    phone: string;
  };
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function AdminCoachApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const [level, setLevel] = useState("L1");
  const [reason, setReason] = useState("");
  const [application, setApplication] = useState<CoachApplication | null>(null);
  const [message, setMessage] = useState("");
  const { auth, ready, jsonHeaders, logout } = useAdminAuth();

  async function loadApplication() {
    if (!jsonHeaders) {
      setMessage("请先登录管理后台");
      return;
    }

    if (auth?.user.role !== "admin") {
      setMessage("只有管理员可以查看教练申请");
      return;
    }

    const response = await fetch(`${apiUrl}/api/admin/coaches/applications/${params.id}`, {
      headers: jsonHeaders,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`加载失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as CoachApplication;
    setApplication(data);
    setLevel(data.level);
    setMessage("已加载申请详情");
  }

  async function review(action: "approve" | "reject" | "request-more-info") {
    if (!jsonHeaders) {
      setMessage("请先登录管理后台");
      return;
    }

    const body =
      action === "approve"
        ? {
            level,
            remark: reason || null
          }
        : {
            reason
          };

    const response = await fetch(`${apiUrl}/api/admin/coaches/applications/${params.id}/${action}`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      setMessage(`审核失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as CoachApplication;
    setApplication(data);
    setMessage("审核操作已保存");
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <Link className="text-sm text-slate-600 underline" href="/coaches/applications">
        返回审核列表
      </Link>
      <h1 className="mt-6 text-2xl font-semibold text-slate-950">教练申请详情</h1>

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} onLogout={logout} />
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm text-white" onClick={loadApplication}>
          加载详情
        </button>
        {message ? <p className="text-sm text-slate-600">{message}</p> : null}
      </section>

      {application ? (
        <>
          <section className="mt-6 grid gap-3 rounded-md border border-slate-200 bg-white p-4 text-sm">
            <p>手机号：{application.user.phone}</p>
            <p>真实姓名：{application.realName ?? "未填写"}</p>
            <p>展示名称：{application.displayName}</p>
            <p>城市：{application.city}</p>
            <p>教学年限：{application.teachingYears} 年</p>
            <p>个人简介：{application.bio ?? "未填写"}</p>
            <p>审核状态：{application.verificationStatus}</p>
            <p>教练等级：{application.level}</p>
            <p>资料状态：{application.status}</p>
            <p>审核备注：{application.verificationRemark ?? "暂无"}</p>
          </section>

          <section className="mt-6 grid gap-3">
            <h2 className="text-lg font-semibold text-slate-950">认证材料</h2>
            {application.certifications.map((certification) => (
              <article key={certification.id} className="rounded-md border border-slate-200 bg-white p-4 text-sm">
                <p>{certification.title}</p>
                <p className="mt-1 text-slate-600">{certification.description ?? "无说明"}</p>
                <p className="mt-1 break-all text-slate-600">URL：{certification.fileUrl}</p>
                <p className="mt-1 text-xs text-slate-500">
                  类型：{certification.certType} · 状态：{certification.status}
                </p>
              </article>
            ))}
          </section>

          <section className="mt-6 grid gap-3 rounded-md border border-slate-200 bg-white p-4">
            <select className="rounded-md border px-3 py-2 text-sm" value={level} onChange={(event) => setLevel(event.target.value)}>
              <option value="L1">L1</option>
              <option value="L2">L2</option>
              <option value="L3">L3</option>
              <option value="L4">L4</option>
              <option value="L5">L5</option>
            </select>
            <textarea className="min-h-24 rounded-md border px-3 py-2 text-sm" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="审核备注、驳回原因或补充材料说明" />
            <div className="flex flex-wrap gap-2">
              <button className="rounded-md bg-emerald-700 px-4 py-2 text-sm text-white" onClick={() => review("approve")}>
                通过
              </button>
              <button className="rounded-md bg-rose-700 px-4 py-2 text-sm text-white" onClick={() => review("reject")}>
                驳回
              </button>
              <button className="rounded-md border px-4 py-2 text-sm" onClick={() => review("request-more-info")}>
                要求补充材料
              </button>
            </div>
          </section>
        </>
      ) : null}
    </main>
  );
}
