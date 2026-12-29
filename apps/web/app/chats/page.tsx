"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader } from "@mengbi/ui";
import { AuthStatus } from "../../lib/AuthStatus";
import { useWebAuth } from "../../lib/use-web-auth";

type ChatSession = {
  id: string;
  student: {
    nickname: string | null;
    phone: string;
  };
  coach: {
    displayName: string;
    user: {
      phone: string;
    };
  };
  lastMessage: string | null;
  lastMessageAt: string | null;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function ChatsPage() {
  return (
    <Suspense fallback={<p role="status">正在加载会话…</p>}>
      <ChatList />
    </Suspense>
  );
}

function ChatList() {
  const searchParams = useSearchParams();
  const coachId = searchParams.get("coachId");
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [message, setMessage] = useState("");
  const { auth, ready, jsonHeaders, logout } = useWebAuth();

  const loadChats = useCallback(async () => {
    if (!jsonHeaders) {
      setMessage("请先登录后查看会话");
      return;
    }

    const response = await fetch(`${apiUrl}/api/chats`, {
      headers: jsonHeaders,
      cache: "no-store"
    });

    if (!response.ok) {
      setMessage(`会话加载失败：${response.status}`);
      return;
    }

    setChats((await response.json()) as ChatSession[]);
    setMessage("已加载会话");
  }, [jsonHeaders]);

  async function createChat() {
    if (!coachId) {
      return;
    }

    if (!jsonHeaders) {
      setMessage("请先以学员身份登录");
      return;
    }

    if (auth?.user.role !== "student") {
      setMessage("只有学员可以主动创建会话");
      return;
    }

    const response = await fetch(`${apiUrl}/api/chats`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        coachId
      })
    });

    if (!response.ok) {
      setMessage(`创建会话失败：${response.status}`);
      return;
    }

    setMessage("会话已创建或已存在");
    await loadChats();
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        description="查看你和教练之间的课程咨询记录，确认上课时间、地点和训练目标。"
        eyebrow="我的聊天"
        title="私聊会话"
      />

      <section className="mt-6 grid gap-3">
        <AuthStatus auth={auth} ready={ready} expectedRoles={["student", "coach"]} onLogout={logout} />
        <div className="flex flex-wrap gap-2">
          <Button onClick={loadChats}>刷新会话</Button>
          {coachId ? (
            <Button variant="outline" onClick={createChat}>
              创建和该教练的会话
            </Button>
          ) : null}
        </div>
        {message ? <p className="rounded-md bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">{message}</p> : null}
      </section>

      <section className="mt-8">
        {chats.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {chats.map((chat) => (
              <ChatCard key={chat.id} chat={chat} />
            ))}
          </div>
        ) : (
          <EmptyState description="刷新会话后，会展示你和教练之间的沟通记录。" title="暂无会话" />
        )}
      </section>
    </main>
  );
}

function ChatCard({ chat }: { chat: ChatSession }) {
  return (
    <Link href={`/chats/${chat.id}`}>
      <Card className="h-full p-5 transition-colors hover:border-emerald-200 hover:bg-emerald-50/50">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">{chat.coach.displayName}</h2>
            <p className="mt-1 text-sm text-slate-600">学员：{chat.student.nickname ?? maskPhone(chat.student.phone)}</p>
          </div>
          <Badge tone="emerald">私聊</Badge>
        </div>
        <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-700">{chat.lastMessage ?? "还没有消息，可以进入会话开始沟通。"}</p>
        <p className="mt-4 text-xs text-slate-500">{chat.lastMessageAt ? new Date(chat.lastMessageAt).toLocaleString() : "暂无更新时间"}</p>
      </Card>
    </Link>
  );
}

function maskPhone(phone: string) {
  if (phone.length < 7) {
    return phone;
  }

  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}
