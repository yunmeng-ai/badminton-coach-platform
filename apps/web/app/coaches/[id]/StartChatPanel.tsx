"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@mengbi/ui";
import { AuthStatus } from "../../../lib/AuthStatus";
import { useWebAuth } from "../../../lib/use-web-auth";

type StartChatPanelProps = {
  coachId: string;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function StartChatPanel({ coachId }: StartChatPanelProps) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { auth, ready, jsonHeaders, logout } = useWebAuth();

  async function startChat() {
    if (!jsonHeaders) {
      setMessage("请先以学员身份登录");
      return;
    }

    if (auth?.user.role !== "student") {
      setMessage("只有学员可以主动发起私聊");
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

    const data = (await response.json()) as { id: string };
    router.push(`/chats/${data.id}`);
  }

  return (
    <Card className="mt-6 p-5">
      <h2 className="text-lg font-semibold text-slate-950">和教练确认上课安排</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">登录学员账号后，可以先发起私聊，确认时间、地点和训练目标。</p>
      <AuthStatus auth={auth} ready={ready} expectedRoles={["student"]} onLogout={logout} embedded />
      <Button onClick={startChat}>私聊教练</Button>
      {message ? <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">{message}</p> : null}
    </Card>
  );
}
