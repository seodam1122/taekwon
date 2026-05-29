import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerSupabase, isSupabaseConfigured } from "@/lib/supabase/server";
import type { ReportRow } from "@/lib/types";
import ReportDetailView from "@/components/ReportDetailView";

export const dynamic = "force-dynamic";

export default async function ReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        Supabase 설정이 필요합니다. <code>README.md</code> 를 참고하세요.
      </div>
    );
  }

  const supabase = createServerSupabase();
  const { data, error } = await supabase.from("reports").select("*").eq("id", id).single();

  if (error || !data) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-4">
      <Link href="/reports" className="text-sm text-neutral-500 hover:text-brand">
        ← 목록으로
      </Link>
      <ReportDetailView row={data as ReportRow} />
    </div>
  );
}
