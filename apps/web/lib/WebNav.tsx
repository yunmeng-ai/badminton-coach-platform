"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@mengbi/ui";
import { WEB_AUTH_CHANGED_EVENT, WEB_AUTH_STORAGE_KEY, useWebAuth } from "./use-web-auth";

const studentLinks = [
  { href: "/venues", label: "找场地" },
  { href: "/coaches", label: "找教练" },
  { href: "/chats", label: "我的聊天" },
  { href: "/orders", label: "我的订单" }
];

const coachLinks = [
  { href: "/coach/application", label: "入驻申请" },
  { href: "/coach/application/status", label: "审核状态" },
  { href: "/coach/venues", label: "授课地点" },
  { href: "/coach/pricing", label: "课程价格" },
  { href: "/coach/orders", label: "教练订单" }
];

export function WebNav() {
  const pathname = usePathname();
  const { auth, ready, logout } = useWebAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-100/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link className="flex items-center gap-2 text-lg font-semibold text-slate-950" href="/">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
              梦
            </span>
            <span>梦笔生花</span>
            <Badge className="hidden sm:inline-flex" tone="emerald">
              深圳羽毛球
            </Badge>
          </Link>
          <div className="flex items-center gap-3 text-sm text-slate-600">
            <span className={`items-center gap-3 ${ready && auth ? "inline-flex" : "hidden"}`} id="web-nav-auth-state">
              <span className="hidden sm:inline" id="web-nav-auth-label">
                {auth ? `${roleLabel(auth.user.role)} · ${auth.user.nickname ?? auth.user.phone}` : ""}
              </span>
              <button
                className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-60"
                id="web-nav-logout-button"
                type="button"
                onClick={logout}
              >
                退出
              </button>
            </span>
            <Link
              className={`rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 ${ready && auth ? "hidden" : ""}`}
              href="/login"
              id="web-nav-login-link"
            >
              登录
            </Link>
          </div>
        </div>
        <nav className="flex gap-2 overflow-x-auto pb-1 text-sm">
          {studentLinks.map((item) => (
            <NavLink key={item.href} active={pathname === item.href} href={item.href} label={item.label} />
          ))}
          <span className="hidden h-9 w-px shrink-0 bg-slate-200 md:inline-block" />
          {coachLinks.map((item) => (
            <NavLink key={item.href} active={pathname === item.href} href={item.href} label={item.label} />
          ))}
        </nav>
      </div>
      <script
        dangerouslySetInnerHTML={{
          __html: `
(() => {
  const storageKey = ${JSON.stringify(WEB_AUTH_STORAGE_KEY)};
  const authChangedEvent = ${JSON.stringify(WEB_AUTH_CHANGED_EVENT)};
  const loginLink = document.getElementById("web-nav-login-link");
  const authState = document.getElementById("web-nav-auth-state");
  const authLabel = document.getElementById("web-nav-auth-label");
  const logoutButton = document.getElementById("web-nav-logout-button");

  function roleLabel(role) {
    if (role === "student") return "学员";
    if (role === "coach") return "教练";
    return role || "";
  }

  function readAuth() {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      localStorage.removeItem(storageKey);
      return null;
    }
  }

  function renderAuth() {
    const auth = readAuth();
    const hasAuth = Boolean(auth?.accessToken && auth?.user);

    loginLink?.classList.toggle("hidden", hasAuth);
    authState?.classList.toggle("hidden", !hasAuth);
    authState?.classList.toggle("inline-flex", hasAuth);

    if (authLabel) {
      authLabel.textContent = hasAuth ? roleLabel(auth.user.role) + " · " + (auth.user.nickname || auth.user.phone || "") : "";
    }
  }

  logoutButton?.addEventListener("click", () => {
    localStorage.removeItem(storageKey);
    window.dispatchEvent(new Event(authChangedEvent));
    renderAuth();
  });

  window.addEventListener("storage", renderAuth);
  window.addEventListener(authChangedEvent, renderAuth);
  renderAuth();
})();
`
        }}
      />
    </header>
  );
}

function NavLink({ active, href, label }: { active: boolean; href: string; label: string }) {
  return (
    <Link
      className={`shrink-0 rounded-md px-3 py-2 font-medium transition-colors ${
        active ? "bg-emerald-600 text-white shadow-sm" : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
      }`}
      href={href}
    >
      {label}
    </Link>
  );
}

function roleLabel(role: string) {
  if (role === "student") {
    return "学员";
  }

  if (role === "coach") {
    return "教练";
  }

  return role;
}
