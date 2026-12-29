"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge, Button } from "@mengbi/ui";
import { useAdminAuth } from "./use-admin-auth";

const adminLinks = [
  { href: "/", label: "数据看板" },
  { href: "/venues", label: "场地管理" },
  { href: "/coaches/applications", label: "教练审核" },
  { href: "/orders", label: "订单管理" },
  { href: "/refunds", label: "退款管理" }
];

export function AdminNav() {
  const pathname = usePathname();
  const { auth, ready, logout } = useAdminAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-sky-100/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link className="flex items-center gap-2 text-lg font-semibold text-slate-950" href="/">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-700 text-sm font-bold text-white">
              运营
            </span>
            <span>梦笔生花运营后台</span>
            <Badge className="hidden sm:inline-flex" tone="sky">
              Admin
            </Badge>
          </Link>
          <div className="flex items-center gap-3 text-sm text-slate-600">
            {ready && auth ? (
              <>
                <span className="hidden sm:inline">管理员 · {auth.user.nickname ?? auth.user.phone}</span>
                <Button size="sm" variant="outline" onClick={logout}>
                  退出
                </Button>
              </>
            ) : (
              <Link className="rounded-md bg-sky-700 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-sky-800" href="/login">
                登录
              </Link>
            )}
          </div>
        </div>
        <nav className="flex gap-2 overflow-x-auto pb-1 text-sm">
          {adminLinks.map((item) => (
            <Link
              key={item.href}
              className={`shrink-0 rounded-md px-3 py-2 font-medium transition-colors ${
                isActive(pathname, item.href) ? "bg-sky-700 text-white shadow-sm" : "border border-slate-200 bg-white text-slate-700 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-800"
              }`}
              href={item.href}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
