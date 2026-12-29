import Link from "next/link";
import { Badge, Card, PageHeader } from "@mengbi/ui";
import { APP_NAME, FIRST_CITY, SPORT_TYPE_LABEL } from "@mengbi/shared";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div>
          <PageHeader
            description="从深圳场地和认证教练出发，完成咨询、预约、Mock 支付、课程完成、评价与退款处理的 MVP 闭环。"
            eyebrow={`${FIRST_CITY} · ${SPORT_TYPE_LABEL} · 教练撮合`}
            title={APP_NAME}
          />
          <div className="mt-6 flex flex-wrap gap-2">
            <Badge tone="emerald">认证教练</Badge>
            <Badge tone="sky">深圳场地</Badge>
            <Badge tone="amber">平台预约</Badge>
            <Badge tone="violet">Mock 支付演示闭环</Badge>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <PrimaryLink href="/venues" label="找场地" />
            <PrimaryLink href="/coaches" label="找教练" />
            <SecondaryLink href="/login" label="登录体验" />
          </div>
        </div>

        <Card className="overflow-hidden p-5">
          <div className="rounded-lg bg-emerald-950 p-5 text-white">
            <p className="text-sm text-emerald-100">MVP 演示路径</p>
            <h2 className="mt-2 text-2xl font-semibold">找教练，从一块场地开始</h2>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs text-emerald-50">
              <div className="rounded-md bg-white/10 p-3">找场地</div>
              <div className="rounded-md bg-white/10 p-3">约教练</div>
              <div className="rounded-md bg-white/10 p-3">看订单</div>
            </div>
          </div>
          <h2 className="mt-5 text-lg font-semibold text-slate-950">快速入口</h2>
          <div className="mt-4 grid gap-2">
            <EntryLink href="/venues" title="找场地" description="查看深圳羽毛球场地和可授课教练" />
            <EntryLink href="/coaches" title="找教练" description="浏览已审核并上线展示的教练" />
            <EntryLink href="/chats" title="我的聊天" description="和教练确认上课安排" />
            <EntryLink href="/orders" title="我的订单" description="查看预约、支付、退款和评价状态" />
            <EntryLink href="/coach/application/status" title="教练中心" description="管理入驻状态、授课地点和课程价格" />
          </div>
        </Card>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-4">
        <Feature title="认证教练" description="教练入驻后经运营审核，公开列表仅展示已通过并上线的教练。" />
        <Feature title="深圳场地" description="围绕深圳羽毛球场地组织供给，让学员按上课地点完成选择。" />
        <Feature title="平台预约" description="从教练详情发起预约，订单状态清晰流转，便于双方确认。" />
        <Feature title="支付闭环" description="使用 Mock 支付覆盖演示链路，展示预约到评价的完整体验。" />
      </section>
    </main>
  );
}

function PrimaryLink({ href, label }: { href: string; label: string }) {
  return (
    <Link className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700" href={href}>
      {label}
    </Link>
  );
}

function SecondaryLink({ href, label }: { href: string; label: string }) {
  return (
    <Link className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-sm hover:border-emerald-200 hover:bg-emerald-50" href={href}>
      {label}
    </Link>
  );
}

function EntryLink({ href, title, description }: { href: string; title: string; description: string }) {
  return (
    <Link className="rounded-md border border-slate-200 p-3 transition-colors hover:border-emerald-200 hover:bg-emerald-50" href={href}>
      <p className="font-medium text-slate-950">{title}</p>
      <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
    </Link>
  );
}

function Feature({ title, description }: { title: string; description: string }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/5">
      <h2 className="font-semibold text-slate-950">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </article>
  );
}
