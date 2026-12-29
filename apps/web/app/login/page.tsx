import { Badge, Card } from "@mengbi/ui";
import Link from "next/link";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

const activeRoleClass = "border-emerald-500 bg-emerald-50 text-emerald-800";
const inactiveRoleClass = "border-slate-200 bg-white text-slate-700";

export default function WebLoginPage() {
  return (
    <main className="mx-auto grid min-h-screen max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
      <section>
        <Badge tone="emerald">梦笔生花 WebApp</Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-normal text-slate-950 sm:text-4xl">登录后继续你的羽毛球预约</h1>
        <p className="mt-4 text-base leading-7 text-slate-600">
          学员可以查看场地、浏览教练、发起聊天和管理订单；教练可以维护入驻资料、授课地点、课程价格和订单。
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <InfoCard title="我是学员" text="找场地、找教练、预约上课。" />
          <InfoCard title="我是教练" text="管理入驻、课程和订单。" />
        </div>
      </section>

      <Card className="p-5 sm:p-6">
        <div>
          <p className="text-sm font-semibold text-emerald-700">账号登录</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">选择身份进入平台</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">演示环境验证码为 `000000`，登录后会自动保存访问凭证。</p>
        </div>

        <form className="mt-6 grid gap-4" id="web-login-form">
          <div className="grid gap-2 text-sm font-medium text-slate-700">
            角色
            <div className="grid grid-cols-2 gap-2">
              <button
                className={`rounded-md border px-3 py-3 text-sm font-medium transition-colors ${activeRoleClass}`}
                data-login-role="student"
                id="web-login-role-student"
                type="button"
              >
                我是学员
              </button>
              <button
                className={`rounded-md border px-3 py-3 text-sm font-medium transition-colors ${inactiveRoleClass}`}
                data-login-role="coach"
                id="web-login-role-coach"
                type="button"
              >
                我是教练
              </button>
            </div>
          </div>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            手机号
            <input
              className="h-11 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              id="web-login-phone"
              name="phone"
              defaultValue="18800000002"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            验证码
            <input
              className="h-11 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              id="web-login-code"
              name="code"
              defaultValue="000000"
            />
          </label>
          <button
            className="inline-flex h-10 items-center justify-center rounded-md bg-emerald-600 px-4 text-sm font-medium text-white shadow-sm shadow-emerald-900/10 transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
            id="web-login-submit"
            type="submit"
          >
            登录并进入平台
          </button>
          <p className="hidden rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600" id="web-login-message" />
        </form>

        <nav className="mt-6 flex flex-wrap gap-2 text-sm">
          <QuickLink href="/venues" label="找场地" />
          <QuickLink href="/coaches" label="找教练" />
          <QuickLink href="/orders" label="我的订单" />
          <QuickLink href="/coach/orders" label="教练订单" />
        </nav>
      </Card>
      <script
        dangerouslySetInnerHTML={{
          __html: `
(() => {
  const fallbackApiUrl = ${JSON.stringify(apiUrl)};
  const storageKey = "mengbi.web.auth";
  const authChangedEvent = "mengbi.web.auth.changed";
  const activeClass = ${JSON.stringify(activeRoleClass)};
  const inactiveClass = ${JSON.stringify(inactiveRoleClass)};
  const roles = {
    student: { phone: "18800000002", redirectTo: "/venues" },
    coach: { phone: "18800000003", redirectTo: "/coach/application/status" }
  };
  let selectedRole = "student";

  const form = document.getElementById("web-login-form");
  const phoneInput = document.getElementById("web-login-phone");
  const codeInput = document.getElementById("web-login-code");
  const message = document.getElementById("web-login-message");
  const submitButton = document.getElementById("web-login-submit");
  const roleButtons = Array.from(document.querySelectorAll("[data-login-role]"));

  function setMessage(text) {
    if (!message) return;
    message.textContent = text;
    message.classList.toggle("hidden", !text);
  }

  function setRole(nextRole) {
    if (!roles[nextRole]) return;
    selectedRole = nextRole;
    if (phoneInput) phoneInput.value = roles[nextRole].phone;

    for (const button of roleButtons) {
      const isActive = button.getAttribute("data-login-role") === nextRole;
      button.className = "rounded-md border px-3 py-3 text-sm font-medium transition-colors " + (isActive ? activeClass : inactiveClass);
    }
  }

  function buildApiUrl(baseUrl, path) {
    const base = baseUrl.replace(/\\/+$/, "");
    const normalizedPath = path.startsWith("/") ? path : "/" + path;
    return base.endsWith("/api") && normalizedPath.startsWith("/api/") ? base + normalizedPath.slice(4) : base + normalizedPath;
  }

  function getBrowserApiBaseUrl(fallbackUrl) {
    const apiProtocol = window.location.protocol === "https:" ? "https:" : "http:";
    return apiProtocol + "//" + window.location.hostname + ":4000";
  }

  for (const button of roleButtons) {
    button.addEventListener("click", () => setRole(button.getAttribute("data-login-role")));
  }

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMessage("");
    if (submitButton) submitButton.disabled = true;

    try {
      const response = await fetch(buildApiUrl(getBrowserApiBaseUrl(fallbackApiUrl), "/api/auth/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: (phoneInput?.value ?? "").trim(),
          code: (codeInput?.value ?? "").trim(),
          role: selectedRole
        })
      });

      if (!response.ok) {
        throw new Error("登录失败：" + response.status);
      }

      const auth = await response.json();

      if (auth.user?.role !== selectedRole) {
        setMessage("该手机号当前角色为 " + auth.user?.role + "，请切换角色或使用对应测试账号");
        return;
      }

      localStorage.setItem(storageKey, JSON.stringify(auth));
      window.dispatchEvent(new Event(authChangedEvent));
      setMessage("登录成功，正在进入对应页面");
      window.location.assign(roles[selectedRole].redirectTo);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "登录失败");
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
})();
`
        }}
      />
    </main>
  );
}

function InfoCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-lg border border-emerald-100 bg-white/80 p-4 shadow-sm">
      <p className="font-semibold text-slate-950">{title}</p>
      <p className="mt-1 text-sm leading-6 text-slate-600">{text}</p>
    </div>
  );
}

function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <Link className="rounded-md border border-slate-200 bg-white px-3 py-2 text-slate-700 hover:border-emerald-200 hover:bg-emerald-50" href={href}>
      {label}
    </Link>
  );
}
