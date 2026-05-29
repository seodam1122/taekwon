import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ReportData } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const supabase = createServerSupabase();
    const { data, error } = await supabase.from("reports").select("*").eq("id", id).single();
    if (error) throw error;
    return NextResponse.json({ report: data });
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const { data: report } = (await req.json()) as { data: ReportData };
    const supabase = createServerSupabase();
    const { error } = await supabase
      .from("reports")
      .update({
        student_name: report.studentName || "(이름 없음)",
        grade: report.grade || null,
        report_year: report.reportYear,
        report_month: report.reportMonth,
        created_date: report.createdDate || null,
        overall_grade: report.overallGrade || null,
        overall_rating: report.overallRating ?? null,
        data: report,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const supabase = createServerSupabase();
    const { error } = await supabase.from("reports").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 500 });
  }
}

function errMsg(err: unknown): string {
  return err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
}
