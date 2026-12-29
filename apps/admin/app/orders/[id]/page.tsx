"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AuthStatus } from "../../../lib/AuthStatus";
import { useAdminAuth } from "../../../lib/use-admin-auth";

type UserInfo = {
  phone: string;
  nickname: string | null;
};

type Payment = {
  id: string;
  paymentNo: string;
  paymentChannel: string;
  amount: number;
  status: string;
  paidAt: string | null;
  createdAt: string;
};

type Refund = {
  id: string;
  reason: string;
  description: string | null;
  requestedAmount: number;
  approvedAmount: number | null;
  status: string;
  applicant: UserInfo;
  admin: UserInfo | null;
  adminRemark: string | null;
  createdAt: string;
};

type Review = {
  id: string;
  rating: number;
  professionalismScore: number | null;
  communicationScore: number | null;
  punctualityScore: number | null;
  content: string | null;
  student: UserInfo;
  createdAt: string;
};

type OrderDetail = {
  id: string;
  orderNo: string;
  status: string;
  paymentStatus: string;
  sportType: string;
  courseDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  coachFee: number;
  venueFee: number;
  includeVenueFee: boolean;
  platformFee: number;
  totalAmount: number;
  coachIncome: number;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  student: UserInfo;
  coach: {
    realName: string | null;
    displayName: string;
    level: string;
    verificationStatus: string;
    status: string;
    user: UserInfo;
  };
  venue: {
    name: string;
    city: string;
    district: string | null;
    address: string;
    status: string;
  };
  payments: Payment[];
  refunds: Refund[];
  reviews: Review[];
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [message, setMessage] = useState("");
  const { auth, ready, headers, logout } = useAdminAuth();

  async function loadOrder() {
    if (!headers) {
      setMessage("请先登录管理后台");
      return;
    }

    if (auth?.user.role !== "admin") {
      setMessage("只有管理员可以查看订单详情");
      return;
    }

    const response = await fetch(`${apiUrl}/api/admin/orders/${params.id}`, {
      headers,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`订单详情加载失败：${response.status}`);
      return;
    }

    setOrder((await response.json()) as OrderDetail);
    setMessage("已加载订单详情");
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <Link className="text-sm text-slate-600 underline" href="/orders">
        返回订单列表
      </Link>
      <h1 className="mt-6 text-2xl font-semibold text-slate-950">订单详情</h1>
      <p className="mt-2 text-sm text-slate-600">本页仅展示订单关联信息，不提供任何交易状态或金额修改入口。</p>

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} onLogout={logout} />
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm text-white" onClick={loadOrder}>
          加载订单详情
        </button>
        {message ? <p className="text-sm text-slate-600">{message}</p> : null}
      </section>

      {order ? (
        <>
          <section className="mt-8 grid gap-4 rounded-md border border-slate-200 bg-white p-4 md:grid-cols-2">
            <DetailItem label="订单号" value={order.orderNo} />
            <DetailItem label="状态" value={`${order.status} / ${order.paymentStatus}`} />
            <DetailItem label="运动类型" value={order.sportType} />
            <DetailItem label="创建时间" value={formatDate(order.createdAt)} />
            <DetailItem label="课程时间" value={`${formatDate(order.startTime)} - ${formatDate(order.endTime)}`} />
            <DetailItem label="课程时长" value={`${order.durationMinutes} 分钟`} />
            <DetailItem label="备注" value={order.note ?? "无"} />
          </section>

          <section className="mt-6 grid gap-4 md:grid-cols-3">
            <InfoBlock title="学员信息">
              <DetailItem label="昵称" value={order.student.nickname ?? "未填"} />
              <DetailItem label="手机号" value={order.student.phone} />
            </InfoBlock>
            <InfoBlock title="教练信息">
              <DetailItem label="真实姓名" value={order.coach.realName ?? "未填"} />
              <DetailItem label="展示名" value={order.coach.displayName} />
              <DetailItem label="等级" value={order.coach.level} />
              <DetailItem label="状态" value={`${order.coach.verificationStatus} / ${order.coach.status}`} />
              <DetailItem label="手机号" value={order.coach.user.phone} />
            </InfoBlock>
            <InfoBlock title="场地信息">
              <DetailItem label="名称" value={order.venue.name} />
              <DetailItem label="城市区域" value={`${order.venue.city} ${order.venue.district ?? ""}`} />
              <DetailItem label="地址" value={order.venue.address} />
              <DetailItem label="状态" value={order.venue.status} />
            </InfoBlock>
          </section>

          <section className="mt-6 grid gap-4 rounded-md border border-slate-200 bg-white p-4 md:grid-cols-2">
            <h2 className="md:col-span-2 text-lg font-semibold text-slate-950">价格信息</h2>
            <DetailItem label="教练费" value={formatPrice(order.coachFee)} />
            <DetailItem label="场地费" value={formatPrice(order.venueFee)} />
            <DetailItem label="平台费" value={formatPrice(order.platformFee)} />
            <DetailItem label="总金额" value={formatPrice(order.totalAmount)} />
            <DetailItem label="教练收入" value={formatPrice(order.coachIncome)} />
            <DetailItem label="是否含场地费" value={order.includeVenueFee ? "是" : "否"} />
          </section>

          <section className="mt-6 grid gap-4">
            <h2 className="text-lg font-semibold text-slate-950">支付记录</h2>
            {order.payments.length ? (
              order.payments.map((payment) => (
                <article key={payment.id} className="rounded-md border border-slate-200 bg-white p-4 text-sm">
                  <p className="font-medium text-slate-950">{payment.paymentNo}</p>
                  <p className="mt-1 text-slate-600">
                    {payment.paymentChannel} · {payment.status} · {formatPrice(payment.amount)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">支付时间：{payment.paidAt ? formatDate(payment.paidAt) : "未支付"}</p>
                </article>
              ))
            ) : (
              <EmptyText text="暂无支付记录" />
            )}
          </section>

          <section className="mt-6 grid gap-4">
            <h2 className="text-lg font-semibold text-slate-950">退款记录</h2>
            {order.refunds.length ? (
              order.refunds.map((refund) => (
                <article key={refund.id} className="rounded-md border border-slate-200 bg-white p-4 text-sm">
                  <p className="font-medium text-slate-950">{refund.reason}</p>
                  <p className="mt-1 text-slate-600">
                    {refund.status} · 申请 {formatPrice(refund.requestedAmount)} · 批准 {refund.approvedAmount === null ? "未处理" : formatPrice(refund.approvedAmount)}
                  </p>
                  <p className="mt-1 text-slate-600">申请人：{refund.applicant.nickname ?? refund.applicant.phone}</p>
                  <p className="mt-1 text-slate-600">管理员：{refund.admin?.nickname ?? refund.admin?.phone ?? "未处理"}</p>
                  <p className="mt-1 text-xs text-slate-500">备注：{refund.adminRemark ?? refund.description ?? "无"}</p>
                </article>
              ))
            ) : (
              <EmptyText text="暂无退款记录" />
            )}
          </section>

          <section className="mt-6 grid gap-4">
            <h2 className="text-lg font-semibold text-slate-950">评价记录</h2>
            {order.reviews.length ? (
              order.reviews.map((review) => (
                <article key={review.id} className="rounded-md border border-slate-200 bg-white p-4 text-sm">
                  <p className="font-medium text-slate-950">{review.rating} 分</p>
                  <p className="mt-1 text-slate-600">
                    专业 {review.professionalismScore ?? "未评"} · 沟通 {review.communicationScore ?? "未评"} · 守时 {review.punctualityScore ?? "未评"}
                  </p>
                  <p className="mt-1 text-slate-600">{review.content ?? "无文字评价"}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    学员：{review.student.nickname ?? review.student.phone} · {formatDate(review.createdAt)}
                  </p>
                </article>
              ))
            ) : (
              <EmptyText text="暂无评价记录" />
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}

function InfoBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 rounded-md border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
      {children}
    </section>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900">{value}</dd>
    </div>
  );
}

function EmptyText({ text }: { text: string }) {
  return <p className="rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">{text}</p>;
}

function formatPrice(price: number) {
  return `${(price / 100).toFixed(2)} 元`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}
