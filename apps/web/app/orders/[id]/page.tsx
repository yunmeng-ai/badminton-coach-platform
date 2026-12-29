"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader, StatusBadge } from "@mengbi/ui";
import { AuthStatus } from "../../../lib/AuthStatus";
import { useWebAuth } from "../../../lib/use-web-auth";

type Order = {
  id: string;
  orderNo: string;
  status: string;
  paymentStatus: string;
  courseDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  coachFee: number;
  venueFee: number;
  platformFee: number;
  totalAmount: number;
  coachIncome: number;
  note: string | null;
  coach: {
    displayName: string;
  };
  venue: {
    name: string;
    address: string;
  };
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function StudentOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState("");
  const { auth, ready, headers, jsonHeaders, logout } = useWebAuth();
  const [refundForm, setRefundForm] = useState({
    reason: "",
    description: "",
    requestedAmount: ""
  });
  const [reviewForm, setReviewForm] = useState({
    rating: "5",
    professionalismScore: "",
    communicationScore: "",
    punctualityScore: "",
    content: ""
  });
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  async function loadOrder() {
    if (!headers) {
      setMessage("请先以学员身份登录");
      return;
    }

    if (auth?.user.role !== "student") {
      setMessage("只有学员可以查看学员订单详情");
      return;
    }

    const response = await fetch(`${apiUrl}/api/orders/${params.id}`, {
      headers,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`订单加载失败：${response.status}`);
      return;
    }

    setOrder((await response.json()) as Order);
    setMessage("已加载订单详情");
  }

  async function mockPay() {
    if (!headers) {
      setMessage("请先以学员身份登录");
      return;
    }

    const response = await fetch(`${apiUrl}/api/orders/${params.id}/mock-pay`, {
      method: "POST",
      headers
    });

    if (!response.ok) {
      setMessage(`Mock 支付失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as { order: Order; idempotent: boolean };
    setOrder(data.order);
    setMessage(data.idempotent ? "订单已支付，无需重复支付" : "Mock 支付成功，订单已预约");
  }

  async function requestRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!jsonHeaders) {
      setMessage("请先以学员身份登录");
      return;
    }

    const response = await fetch(`${apiUrl}/api/orders/${params.id}/refunds`, {
      method: "POST",
      headers: {
        ...jsonHeaders
      },
      body: JSON.stringify({
        reason: refundForm.reason,
        description: refundForm.description || null,
        requestedAmount: refundForm.requestedAmount ? Number(refundForm.requestedAmount) : undefined
      })
    });

    if (!response.ok) {
      setMessage(`退款申请失败：${response.status}`);
      return;
    }

    const data = (await response.json()) as { order: Order };
    setOrder(data.order);
    setMessage("退款申请已提交，等待管理员处理");
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!jsonHeaders) {
      setMessage("请先以学员身份登录");
      return;
    }

    const response = await fetch(`${apiUrl}/api/orders/${params.id}/reviews`, {
      method: "POST",
      headers: {
        ...jsonHeaders
      },
      body: JSON.stringify({
        rating: Number(reviewForm.rating),
        professionalismScore: reviewForm.professionalismScore ? Number(reviewForm.professionalismScore) : undefined,
        communicationScore: reviewForm.communicationScore ? Number(reviewForm.communicationScore) : undefined,
        punctualityScore: reviewForm.punctualityScore ? Number(reviewForm.punctualityScore) : undefined,
        content: reviewForm.content || null
      })
    });

    if (!response.ok) {
      setMessage(`评价提交失败：${response.status}`);
      return;
    }

    setReviewSubmitted(true);
    setMessage("评价已提交");
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link className="text-sm font-medium text-emerald-700 hover:text-emerald-900" href="/orders">
        返回订单列表
      </Link>
      <div className="mt-6">
        <PageHeader
          description="查看预约、支付、退款和评价状态。已预约订单可以申请退款，已完成订单可以评价，但不能走普通退款。"
          eyebrow="学员订单"
          title="订单详情"
        />
      </div>

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} expectedRoles={["student"]} onLogout={logout} />
        <div>
          <Button onClick={loadOrder}>刷新订单详情</Button>
        </div>
        {message ? <p className="rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      </section>

      {order ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.9fr]">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">{order.orderNo}</p>
                <h2 className="mt-1 text-xl font-semibold text-slate-950">{order.coach.displayName}</h2>
              </div>
              <StatusBadge label={statusLabel(order.status)} status={order.status} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="sky">{paymentStatusLabel(order.paymentStatus)}</Badge>
              {order.status === "scheduled" ? <Badge tone="amber">scheduled 可申请退款</Badge> : null}
              {order.status === "completed" ? <Badge tone="emerald">completed 可评价</Badge> : null}
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              业务规则：已预约订单可以申请普通退款；已完成订单可以评价，不能再走普通退款流程。
            </p>
          </Card>

          <Card className="p-5">
            <h2 className="text-lg font-semibold text-slate-950">价格信息</h2>
            <dl className="mt-4 grid gap-4">
              <DetailItem label="教练费" value={formatPrice(order.coachFee)} />
              <DetailItem label="场地费" value={formatPrice(order.venueFee)} />
              <DetailItem label="平台费" value={formatPrice(order.platformFee)} />
              <DetailItem label="合计金额" value={formatPrice(order.totalAmount)} />
            </dl>
          </Card>

          <InfoSection title="订单信息">
            <DetailItem label="上课时间" value={`${new Date(order.startTime).toLocaleString()} - ${new Date(order.endTime).toLocaleString()}`} />
            <DetailItem label="课程时长" value={`${order.durationMinutes} 分钟`} />
            <DetailItem label="备注" value={order.note ?? "无"} />
          </InfoSection>

          <InfoSection title="教练信息">
            <DetailItem label="教练" value={order.coach.displayName} />
            <DetailItem label="教练收入" value={formatPrice(order.coachIncome)} />
          </InfoSection>

          <InfoSection title="场地信息">
            <DetailItem label="场地" value={order.venue.name} />
            <DetailItem label="地址" value={order.venue.address} />
          </InfoSection>

          <InfoSection title="支付信息">
            <DetailItem label="支付状态" value={paymentStatusLabel(order.paymentStatus)} />
            <DetailItem label="支付说明" value={order.paymentStatus === "mock_paid" ? "已完成 Mock 支付" : "待订单进入支付阶段后处理"} />
          </InfoSection>
        </div>
      ) : (
        <div className="mt-6">
          <EmptyState description="点击刷新订单详情后，会展示订单、支付、退款和评价入口。" title="尚未加载订单" />
        </div>
      )}

      {order?.status === "pending_payment" ? (
        <Card className="mt-6 p-5">
          <h2 className="text-lg font-semibold text-slate-950">支付信息</h2>
          <p className="mt-2 text-sm text-slate-600">教练确认后，订单可以进行 Mock 支付；重复点击不会生成重复成功支付记录。</p>
          <Button className="mt-4" onClick={mockPay}>Mock 支付</Button>
        </Card>
      ) : null}

      {order?.status === "scheduled" ? (
        <form className="mt-6 grid gap-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm" onSubmit={requestRefund}>
          <h2 className="text-lg font-semibold text-slate-950">申请退款</h2>
          <p className="text-sm text-slate-600">当前订单为 scheduled，可提交普通退款申请。管理员处理后会更新退款状态。</p>
          <input className={inputClass} value={refundForm.reason} onChange={(event) => setRefundForm({ ...refundForm, reason: event.target.value })} placeholder="退款原因" />
          <textarea className={`${inputClass} min-h-24 py-2`} value={refundForm.description} onChange={(event) => setRefundForm({ ...refundForm, description: event.target.value })} placeholder="退款说明，可选" />
          <input className={inputClass} value={refundForm.requestedAmount} onChange={(event) => setRefundForm({ ...refundForm, requestedAmount: event.target.value })} placeholder={`退款金额，单位分，默认 ${order.totalAmount}`} />
          <Button variant="secondary" type="submit">提交退款申请</Button>
        </form>
      ) : null}

      {order?.status === "completed" ? (
        <form className="mt-6 grid gap-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm" onSubmit={submitReview}>
          <h2 className="text-lg font-semibold text-slate-950">评价教练</h2>
          <p className="text-sm text-slate-600">当前订单已完成，可以提交评价；completed 订单不能走普通退款流程。</p>
          {reviewSubmitted ? <Badge tone="emerald">已评价</Badge> : null}
          <select className={inputClass} value={reviewForm.rating} onChange={(event) => setReviewForm({ ...reviewForm, rating: event.target.value })}>
            <option value="5">5 分</option>
            <option value="4">4 分</option>
            <option value="3">3 分</option>
            <option value="2">2 分</option>
            <option value="1">1 分</option>
          </select>
          <div className="grid gap-3 md:grid-cols-3">
            <input className={inputClass} value={reviewForm.professionalismScore} onChange={(event) => setReviewForm({ ...reviewForm, professionalismScore: event.target.value })} placeholder="专业度，可选 1-5" />
            <input className={inputClass} value={reviewForm.communicationScore} onChange={(event) => setReviewForm({ ...reviewForm, communicationScore: event.target.value })} placeholder="沟通，可选 1-5" />
            <input className={inputClass} value={reviewForm.punctualityScore} onChange={(event) => setReviewForm({ ...reviewForm, punctualityScore: event.target.value })} placeholder="守时，可选 1-5" />
          </div>
          <textarea className={`${inputClass} min-h-24 py-2`} value={reviewForm.content} onChange={(event) => setReviewForm({ ...reviewForm, content: event.target.value })} placeholder="文字评价，可选" />
          <Button type="submit" disabled={reviewSubmitted}>提交评价</Button>
        </form>
      ) : null}
    </main>
  );
}

const inputClass = "h-11 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100";

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900">{value}</dd>
    </div>
  );
}

function InfoSection({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <Card className="p-5">
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
      <dl className="mt-4 grid gap-4">{children}</dl>
    </Card>
  );
}

function formatPrice(price: number) {
  return `¥${(price / 100).toFixed(2)}`;
}

function statusLabel(status: string) {
  if (status === "completed") {
    return "已完成";
  }

  if (status === "scheduled") {
    return "已预约 / 待上课";
  }

  return status;
}

function paymentStatusLabel(status: string) {
  const labels: Record<string, string> = {
    unpaid: "未支付",
    mock_paid: "Mock 已支付",
    refunded: "已退款",
    partial_refunded: "部分退款"
  };

  return labels[status] ?? status;
}
