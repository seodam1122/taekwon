import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase, REPORTS_BUCKET } from "@/lib/supabase/server";
import type { ReportData } from "@/lib/types";

export const runtime = "nodejs";

/** 저장된 리포트 목록 (최신순) */
export async function GET() {
  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("reports")
      .select("id, student_name, grade, report_year, report_month, created_date, image_url, overall_grade, overall_rating, created_at")
      .order("report_year", { ascending: false })
      .order("report_month", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ reports: data ?? [] });
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 500 });
  }
}

/** 리포트 저장 (이미지 업로드 + 행 삽입) */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      data: ReportData;
      imageBase64?: string;
      mimeType?: string;
    };

    const { data: report } = body;
    if (!report) {
      return NextResponse.json({ error: "리포트 데이터가 없습니다." }, { status: 400 });
    }

    const supabase = createServerSupabase();
    let imageUrl: string | null = null;

    if (body.imageBase64) {
      const ext = (body.mimeType || "image/png").split("/")[1] || "png";
      const path = `${Date.now()}-${cryptoName(report.studentName)}.${ext}`;
      const buffer = Buffer.from(body.imageBase64, "base64");
      const { error: uploadError } = await supabase.storage
        .from(REPORTS_BUCKET)
        .upload(path, buffer, { contentType: body.mimeType || "image/png", upsert: false });

      if (uploadError) {
        console.error("storage upload error", uploadError);
      } else {
        const { data: pub } = supabase.storage.from(REPORTS_BUCKET).getPublicUrl(path);
        imageUrl = pub.publicUrl;
      }
    }

    const { data: inserted, error } = await supabase
      .from("reports")
      .insert({
        student_name: report.studentName || "(이름 없음)",
        grade: report.grade || null,
        report_year: report.reportYear,
        report_month: report.reportMonth,
        created_date: report.createdDate || null,
        image_url: imageUrl,
        overall_grade: report.overallGrade || null,
        overall_rating: report.overallRating ?? null,
        data: report,
      })
      .select("id")
      .single();

    if (error) throw error;
    return NextResponse.json({ id: inserted.id });
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 500 });
  }
}

function cryptoName(name: string): string {
  return (name || "report").replace(/[^a-zA-Z0-9가-힣]/g, "_").slice(0, 30);
}

function errMsg(err: unknown): string {
  return err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
}
