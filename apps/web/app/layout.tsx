import type { Metadata } from "next";
import { WebNav } from "../lib/WebNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "梦笔生花",
  description: "深圳羽毛球教练撮合 WebApp"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        <WebNav />
        <div className="min-h-screen">{children}</div>
      </body>
    </html>
  );
}
