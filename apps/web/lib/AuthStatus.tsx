"use client";

import type { StoredAuth, UserRole } from "@mengbi/shared";
import Link from "next/link";

type AuthStatusProps = {
  auth: StoredAuth | null;
  ready: boolean;
  expectedRoles: UserRole[];
  onLogout: () => void;
  embedded?: boolean;
};

export function AuthStatus({ auth, ready, expectedRoles, onLogout, embedded = false }: AuthStatusProps) {
  const baseClass = embedded ? "text-sm text-slate-700" : "rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700";
  const warningClass = embedded ? "text-sm text-amber-800" : "rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800";

  if (!ready) {
    return <p className={embedded ? "text-sm text-slate-600" : "rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600"}>正在读取登录状态...</p>;
  }

  if (!auth) {
    return (
      <section className={warningClass}>
        <p>当前未登录，请先登录后再访问此功能。</p>
        <Link className="mt-3 inline-block rounded-md bg-slate-950 px-3 py-2 text-white" href="/login">
          去登录
        </Link>
      </section>
    );
  }

  const roleAllowed = expectedRoles.includes(auth.user.role);

  return (
    <section className={baseClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          当前登录：{auth.user.role} · {auth.user.nickname ?? auth.user.phone}
          {roleAllowed ? "" : " · 当前角色不适合访问此页面"}
        </p>
        <button className="rounded-md border px-3 py-2 text-sm" onClick={onLogout}>
          退出登录
        </button>
      </div>
    </section>
  );
}
