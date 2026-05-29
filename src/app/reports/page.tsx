import Link from "next/link";
import { createServerSupabase, isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface ListRow {
  id: string;
  student_name: string;
  grade: string | null;
  report_year: number | null;
  report_month: number | null;
  overall_grade: string | null;
  created_at: string;
}

export default async function ReportsPage() {
  if (!isSupabaseConfigured()) {
    return <SetupNotice />;
  }

  let rows: ListRow[] = [];
  let error: string | null = null;

  try {
    const supabase = createServerSupabase();
    const { data, error: e } = await supabase
      .from("reports")
      .select("id, student_name, grade, report_year, report_month, overall_grade, created_at")
      .order("report_year", { ascending: false })
      .order("report_month", { ascending: false })
      .order("created_at", { ascending: false });
    if (e) throw e;
    rows = (data as ListRow[]) ?? [];
  } catch (e) {
    error = e instanceof Error ? e.message : "조회 실패";
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight">저장된 리포트</h1>
        <Link
          href="/"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          + 새 리포트
        </Link>
      </div>

      {error && <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

      {rows.length === 0 && !error ? (
        <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-neutral-500">
          저장된 리포트가 없습니다. 새 리포트를 만들어 보세요.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => (
            <Link
              key={r.id}
              href={`/reports/${r.id}`}
              className="rounded-xl border border-neutral-200 bg-white p-4 transition hover:border-brand hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold">{r.student_name}</span>
                {r.overall_grade && (
                  <span className="rounded-md bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">
                    {r.overall_grade}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-neutral-500">
                {r.report_year ?? "—"}년 {r.report_month ?? "—"}월 {r.grade ? `· ${r.grade}` : ""}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function SetupNotice() {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
      <h2 className="mb-2 text-base font-bold">Supabase 설정이 필요합니다</h2>
      <p>
        <code>.env.local</code> 에 <code>NEXT_PUBLIC_SUPABASE_URL</code> 과{" "}
        <code>SUPABASE_SERVICE_ROLE_KEY</code> 를 설정한 뒤 <code>supabase/schema.sql</code> 을 실행하세요.
        자세한 내용은 <code>README.md</code> 를 참고하세요.
      </p>
    </div>
  );
}
