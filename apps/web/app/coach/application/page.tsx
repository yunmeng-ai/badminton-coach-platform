"use client";

import { FormEvent, useState } from "react";
import { Badge, Button, Card, PageHeader, StatusBadge } from "@mengbi/ui";
import { AuthStatus } from "../../../lib/AuthStatus";
import { useWebAuth } from "../../../lib/use-web-auth";

type ApplicationResponse = {
  id: string;
  displayName: string;
  verificationStatus: string;
  verificationRemark: string | null;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function CoachApplicationPage() {
  const [message, setMessage] = useState("");
  const [application, setApplication] = useState<ApplicationResponse | null>(null);
  const { auth, ready, jsonHeaders, logout } = useWebAuth();
  const [form, setForm] = useState({
    realName: "",
    displayName: "",
    city: "深圳",
    teachingYears: "0",
    bio: "",
    certificateDescription: "",
    certificateFileUrl: "",
    awardDescription: "",
    awardFileUrl: "",
    experienceDescription: "",
    experienceFileUrl: ""
  });

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!jsonHeaders) {
      setMessage("请先以教练身份登录");
      return;
    }

    if (auth?.user.role !== "coach") {
      setMessage("只有教练可以提交入驻申请");
      return;
    }

    const response = await fetch(`${apiUrl}/api/coach/applications`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        ...form,
        teachingYears: Number(form.teachingYears)
      })
    });

    if (!response.ok) {
      setMessage(`提交失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as ApplicationResponse;
    setApplication(data);
    setMessage("入驻申请已提交，等待管理员审核");
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageHeader
        description="填写展示资料、教学经历和证明材料，提交后管理员会进行入驻审核。当前 MVP 使用文本说明或演示链接记录材料。"
        eyebrow="教练入驻"
        title="提交入驻申请"
      />

      <section className="mt-6">
        <AuthStatus auth={auth} ready={ready} expectedRoles={["coach"]} onLogout={logout} />
      </section>

      <form className="mt-6 grid gap-6" onSubmit={submitApplication}>
        <Card className="p-5">
          <FormSectionHeader description="用于管理员核验身份，也会影响学员端展示名称。" title="基础资料" />
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="真实姓名">
              <input className={inputClass} value={form.realName} onChange={(event) => setForm({ ...form, realName: event.target.value })} placeholder="请输入真实姓名" />
            </Field>
            <Field label="展示名称">
              <input className={inputClass} value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} placeholder="如：李教练" />
            </Field>
            <Field label="城市">
              <input className={inputClass} value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} placeholder="深圳" />
            </Field>
            <Field label="教学年限">
              <input className={inputClass} min="0" type="number" value={form.teachingYears} onChange={(event) => setForm({ ...form, teachingYears: event.target.value })} placeholder="如：3" />
            </Field>
          </div>
          <Field className="mt-4" label="个人简介">
            <textarea
              className={`${inputClass} min-h-28 py-2`}
              value={form.bio}
              onChange={(event) => setForm({ ...form, bio: event.target.value })}
              placeholder="简要介绍教学风格、擅长方向和适合的学员类型"
            />
          </Field>
        </Card>

        <Card className="p-5">
          <FormSectionHeader description="用结构化说明展示你的专业背景，便于管理员快速审核。" title="专业能力" />
          <div className="mt-4 grid gap-4">
            <Field label="证书说明">
              <textarea
                className={`${inputClass} min-h-24 py-2`}
                value={form.certificateDescription}
                onChange={(event) => setForm({ ...form, certificateDescription: event.target.value })}
                placeholder="如：国家二级运动员、教练员证书等"
              />
            </Field>
            <Field label="奖项说明">
              <textarea
                className={`${inputClass} min-h-24 py-2`}
                value={form.awardDescription}
                onChange={(event) => setForm({ ...form, awardDescription: event.target.value })}
                placeholder="如：市级比赛成绩、校队经历或俱乐部赛事成绩"
              />
            </Field>
            <Field label="教学经历">
              <textarea
                className={`${inputClass} min-h-24 py-2`}
                value={form.experienceDescription}
                onChange={(event) => setForm({ ...form, experienceDescription: event.target.value })}
                placeholder="说明过往教学对象、课程类型和训练成果"
              />
            </Field>
          </div>
        </Card>

        <Card className="p-5">
          <FormSectionHeader description="MVP 暂不接真实文件上传，可填写演示链接或材料存放地址。" title="材料链接" />
          <div className="mt-4 grid gap-4">
            <Field label="证书材料链接">
              <input className={inputClass} value={form.certificateFileUrl} onChange={(event) => setForm({ ...form, certificateFileUrl: event.target.value })} placeholder="可选，填写 mock URL" />
            </Field>
            <Field label="奖项材料链接">
              <input className={inputClass} value={form.awardFileUrl} onChange={(event) => setForm({ ...form, awardFileUrl: event.target.value })} placeholder="可选，填写 mock URL" />
            </Field>
            <Field label="教学经历材料链接">
              <input className={inputClass} value={form.experienceFileUrl} onChange={(event) => setForm({ ...form, experienceFileUrl: event.target.value })} placeholder="可选，填写 mock URL" />
            </Field>
          </div>
        </Card>

        <div>
          <Button size="lg" type="submit">
            提交入驻申请
          </Button>
        </div>
      </form>

      {message ? <p className="mt-4 rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      {application ? (
        <Card className="mt-6 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Badge tone="emerald">申请已记录</Badge>
              <h2 className="mt-3 text-lg font-semibold text-slate-950">{application.displayName}</h2>
              <p className="mt-1 text-sm text-slate-600">申请 ID：{application.id}</p>
            </div>
            <StatusBadge label={applicationStatusLabel(application.verificationStatus)} status={application.verificationStatus} />
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-600">审核备注：{application.verificationRemark ?? "暂无备注，请等待管理员审核。"}</p>
        </Card>
      ) : null}
    </main>
  );
}

const inputClass = "h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none transition-colors focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100";

function FormSectionHeader({ description, title }: { description: string; title: string }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

function Field({ children, className, label }: { children: React.ReactNode; className?: string; label: string }) {
  return (
    <label className={`grid gap-2 text-sm font-medium text-slate-700 ${className ?? ""}`}>
      <span>{label}</span>
      {children}
    </label>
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
