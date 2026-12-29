"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AuthStatus } from "../../../lib/AuthStatus";
import { useAdminAuth } from "../../../lib/use-admin-auth";

type CoachApplication = {
  id: string;
  realName: string | null;
  displayName: string;
  city: string;
  teachingYears: number;
  verificationStatus: string;
  verificationRemark: string | null;
  level: string;
  user: {
    phone: string;
  };
};

type ApplicationListResponse = {
  items: CoachApplication[];
  total: number;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function AdminCoachApplicationsPage() {
  const [status, setStatus] = useState("pending");
  const [keyword, setKeyword] = useState("");
  const [applications, setApplications] = useState<CoachApplication[]>([]);
  const [message, setMessage] = useState("");
  const { auth, ready, headers, logout } = useAdminAuth();

  const loadApplications = useCallback(async () => {
    if (!headers) {
      setMessage("请先登录管理后台");
      return;
    }

    if (auth?.user.role !== "admin") {
      setMessage("只有管理员可以查看教练审核");
      return;
    }

    const search = new URLSearchParams();
    if (status) {
      search.set("status", status);
    }
    if (keyword) {
      search.set("keyword", keyword);
    }

    const response = await fetch(`${apiUrl}/api/admin/coaches/applications?${search.toString()}`, {
      headers,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`加载失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as ApplicationListResponse;
    setApplications(data.items);
    setMessage(`已加载 ${data.total} 条申请`);
  }, [auth?.user.role, headers, keyword, status]);

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="text-2xl font-semibold text-slate-950">教练审核</h1>
      <p className="mt-2 text-sm text-slate-600">查看教练入驻资料，完成通过、驳回或要求补充材料的审核动作。</p>

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} onLogout={logout} />
        <div className="grid gap-2 md:grid-cols-3">
          <select className="rounded-md border px-3 py-2 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">全部状态</option>
            <option value="pending">待审核</option>
            <option value="approved">已通过</option>
            <option value="rejected">已驳回</option>
            <option value="need_more_info">需补充材料</option>
          </select>
          <input className="rounded-md border px-3 py-2 text-sm" value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="姓名、昵称、城市、手机号" />
          <button className="rounded-md bg-slate-950 px-4 py-2 text-sm text-white" onClick={loadApplications}>
            查询
          </button>
        </div>
        {message ? <p className="text-sm text-slate-600">{message}</p> : null}
      </section>

      <section className="mt-8 grid gap-3">
        {applications.map((application) => (
          <article key={application.id} className="rounded-md border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-950">{application.displayName}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {application.realName ?? "真实姓名未填"} · {application.city} · {application.teachingYears} 年
                </p>
                <p className="mt-1 text-sm text-slate-600">手机号：{application.user.phone}</p>
                <p className="mt-1 text-xs text-slate-500">
                  状态：{application.verificationStatus} · 等级：{application.level}
                </p>
              </div>
              <Link className="rounded-md border px-3 py-2 text-sm" href={`/coaches/applications/${application.id}`}>
                查看审核
              </Link>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
