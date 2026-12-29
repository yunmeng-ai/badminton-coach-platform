"use client";

import type { StoredAuth } from "@mengbi/shared";
import Link from "next/link";

type AuthStatusProps = {
  auth: StoredAuth | null;
  ready: boolean;
  onLogout: () => void;
};

export function AuthStatus({ auth, ready, onLogout }: AuthStatusProps) {
  if (!ready) {
    return <p className="rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">正在读取登录状态...</p>;
  }

  if (!auth) {
    return (
      <section className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        <p>当前未登录，请先登录管理后台。</p>
        <Link className="mt-3 inline-block rounded-md bg-slate-950 px-3 py-2 text-white" href="/login">
          去登录
        </Link>
      </section>
    );
  }

  return (
    <section className="rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          当前登录：admin · {auth.user.nickname ?? auth.user.phone}
          {auth.user.role === "admin" ? "" : " · 当前账号不是管理员"}
        </p>
        <button className="rounded-md border px-3 py-2 text-sm" onClick={onLogout}>
          退出登录
        </button>
      </div>
    </section>
  );
}
