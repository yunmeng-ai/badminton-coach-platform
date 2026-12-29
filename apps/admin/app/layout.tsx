import type { Metadata } from "next";
import { AdminNav } from "../lib/AdminNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "梦笔生花管理后台",
  description: "深圳羽毛球教练撮合平台管理后台"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        <AdminNav />
        <div className="min-h-screen">{children}</div>
      </body>
    </html>
  );
}
