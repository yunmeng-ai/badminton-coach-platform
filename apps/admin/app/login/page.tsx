"use client";

import { getBrowserApiBaseUrl, loginWithMockCode, saveStoredAuth } from "@mengbi/shared";
import { Badge, Button, Card } from "@mengbi/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ADMIN_AUTH_STORAGE_KEY } from "../../lib/use-admin-auth";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function AdminLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("18800000001");
  const [code, setCode] = useState("000000");
  const [message, setMessage] = useState("");

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const auth = await loginWithMockCode(getBrowserApiBaseUrl(apiUrl), {
        phone,
        code,
        role: "admin"
      });

      if (auth.user.role !== "admin") {
        setMessage(`该手机号当前角色为 ${auth.user.role}，不能进入管理后台`);
        return;
      }

      saveStoredAuth(ADMIN_AUTH_STORAGE_KEY, auth);
      setMessage("管理员登录成功，正在进入看板");
      router.push("/");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "登录失败");
    }
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
      <section>
        <Badge tone="sky">梦笔生花运营后台</Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-normal text-slate-950 sm:text-4xl">用运营视角查看平台状态</h1>
        <p className="mt-4 text-base leading-7 text-slate-600">
          管理后台用于查看运营数据、管理深圳场地、审核教练入驻、跟踪订单和处理退款，帮助演示平台从供给到交易的运营闭环。
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <InfoCard title="运营数据看板" text="快速查看用户、供给、订单和服务质量。" />
          <InfoCard title="订单与退款管理" text="查看交易记录，处理退款申请。" />
        </div>
      </section>

      <Card className="p-5 sm:p-6">
        <p className="text-sm font-semibold text-sky-700">管理员登录</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-950">进入运营后台</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">演示环境验证码为 `000000`，仅管理员账号可以进入后台。</p>

        <form className="mt-6 grid gap-4" onSubmit={submitLogin}>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            手机号
            <input className="h-11 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100" value={phone} onChange={(event) => setPhone(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            验证码
            <input className="h-11 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100" value={code} onChange={(event) => setCode(event.target.value)} />
          </label>
          <Button variant="secondary" type="submit">
            登录运营后台
          </Button>
          {message ? <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">{message}</p> : null}
        </form>

        <Link className="mt-6 inline-flex text-sm font-medium text-sky-700 hover:text-sky-900" href="/">
          返回运营看板
        </Link>
      </Card>
    </main>
  );
}

function InfoCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-lg border border-sky-100 bg-white/80 p-4 shadow-sm">
      <p className="font-semibold text-slate-950">{title}</p>
      <p className="mt-1 text-sm leading-6 text-slate-600">{text}</p>
    </div>
  );
}
