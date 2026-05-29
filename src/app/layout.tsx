import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "성장 리포트 변환기",
  description: "성장 리포트 이미지를 표 데이터로 변환하고 이번 달/지난 달 점수를 비교·저장합니다.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen">
        <header className="border-b border-neutral-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                GS
              </span>
              <span className="text-lg font-extrabold tracking-tight">성장 리포트 변환기</span>
            </Link>
            <nav className="flex items-center gap-5 text-sm font-medium text-neutral-600">
              <Link href="/" className="hover:text-brand">
                새 리포트
              </Link>
              <Link href="/reports" className="hover:text-brand">
                저장된 리포트
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
