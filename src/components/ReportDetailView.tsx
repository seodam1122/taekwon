"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ReportData, ReportRow } from "@/lib/types";
import { averageScore } from "@/lib/compare";
import ReportEditor from "./ReportEditor";
import ComparisonTable from "./ComparisonTable";

type Tab = "compare" | "edit";

export default function ReportDetailView({ row }: { row: ReportRow }) {
  const router = useRouter();
  const [data, setData] = useState<ReportData>(row.data);
  const [tab, setTab] = useState<Tab>("compare");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/reports/${row.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "저장 실패");
      setMsg("저장되었습니다.");
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "저장 중 오류");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm("이 리포트를 삭제할까요?")) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/reports/${row.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("삭제 실패");
      router.push("/reports");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "삭제 중 오류");
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {data.studentName || "(이름 없음)"}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {data.reportYear ?? "—"}년 {data.reportMonth ?? "—"}월
            {data.grade ? ` · ${data.grade}` : ""}
            {data.overallGrade ? ` · 등급 ${data.overallGrade}` : ""}
            {averageScore(data) !== null ? ` · 평균 ${averageScore(data)}점` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={save}
            disabled={saving}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-40"
          >
            {saving ? "저장 중…" : "변경사항 저장"}
          </button>
          <button
            onClick={remove}
            disabled={deleting}
            className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40"
          >
            삭제
          </button>
        </div>
      </div>

      {msg && <p className="rounded-md bg-neutral-100 px-3 py-2 text-sm text-neutral-700">{msg}</p>}

      {row.image_url && (
        <details className="rounded-xl border border-neutral-200 bg-white p-4">
          <summary className="cursor-pointer text-sm font-medium text-neutral-600">
            원본 이미지 보기
          </summary>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={row.image_url}
            alt="원본 리포트"
            className="mt-3 max-h-[600px] rounded-lg border border-neutral-200 object-contain"
          />
        </details>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => setTab("compare")}
          className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
            tab === "compare" ? "bg-brand text-white" : "bg-neutral-100 text-neutral-600"
          }`}
        >
          이번 달 vs 지난 달
        </button>
        <button
          onClick={() => setTab("edit")}
          className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
            tab === "edit" ? "bg-brand text-white" : "bg-neutral-100 text-neutral-600"
          }`}
        >
          표 편집
        </button>
      </div>

      {tab === "compare" ? <ComparisonTable data={data} /> : <ReportEditor data={data} onChange={setData} />}
    </div>
  );
}
