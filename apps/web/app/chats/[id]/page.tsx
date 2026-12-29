"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader } from "@mengbi/ui";
import { AuthStatus } from "../../../lib/AuthStatus";
import { useWebAuth } from "../../../lib/use-web-auth";

type ChatMessage = {
  id: string;
  sender: {
    role: string;
    nickname: string | null;
    phone: string;
  };
  content: string;
  messageType: "text";
  createdAt: string;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function ChatDetailPage() {
  const params = useParams<{ id: string }>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [content, setContent] = useState("");
  const [message, setMessage] = useState("");
  const { auth, ready, jsonHeaders, logout } = useWebAuth();

  async function loadMessages() {
    if (!jsonHeaders) {
      setMessage("请先登录后查看消息");
      return;
    }

    const response = await fetch(`${apiUrl}/api/chats/${params.id}/messages`, {
      headers: jsonHeaders,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`消息加载失败：${response.status}`);
      return;
    }

    setMessages((await response.json()) as ChatMessage[]);
    setMessage("已加载消息");
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!jsonHeaders) {
      setMessage("请先登录后发送消息");
      return;
    }

    const response = await fetch(`${apiUrl}/api/chats/${params.id}/messages`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        content
      })
    });

    if (!response.ok) {
      setMessage(`发送失败：${response.status}`);
      return;
    }

    setContent("");
    await loadMessages();
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link className="text-sm font-medium text-emerald-700 hover:text-emerald-900" href="/chats">
        返回会话列表
      </Link>
      <div className="mt-6">
        <PageHeader description="在这里确认训练目标、上课时间和场地安排。" eyebrow="私聊详情" title="课程沟通" />
      </div>

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} expectedRoles={["student", "coach"]} onLogout={logout} />
        <div>
          <Button onClick={loadMessages}>刷新消息</Button>
        </div>
        {message ? <p className="rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      </section>

      <Card className="mt-6 min-h-80 p-4">
        {messages.length ? (
          <section className="grid gap-3">
            {messages.map((item) => (
              <MessageBubble key={item.id} item={item} mine={item.sender.phone === auth?.user.phone} />
            ))}
          </section>
        ) : (
          <EmptyState description="刷新消息后会显示当前会话内容，也可以直接发送第一条消息。" title="暂无消息" />
        )}
      </Card>

      <form className="mt-6 grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm" onSubmit={sendMessage}>
        <textarea
          className="min-h-24 rounded-md border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="输入消息，和对方确认上课安排"
        />
        <Button type="submit">发送消息</Button>
      </form>
    </main>
  );
}

function MessageBubble({ item, mine }: { item: ChatMessage; mine: boolean }) {
  return (
    <article className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[82%] rounded-lg px-4 py-3 ${mine ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-900"}`}>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge tone={mine ? "emerald" : "slate"}>{item.sender.nickname ?? maskPhone(item.sender.phone)}</Badge>
          <span className={`text-xs ${mine ? "text-emerald-50" : "text-slate-500"}`}>{new Date(item.createdAt).toLocaleString()}</span>
        </div>
        <p className="text-sm leading-6">{item.content}</p>
      </div>
    </article>
  );
}

function maskPhone(phone: string) {
  if (phone.length < 7) {
    return phone;
  }

  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}
