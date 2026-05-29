"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ReportData } from "@/lib/types";
import { createEmptyReport } from "@/lib/constants";
import { averageScore } from "@/lib/compare";
import ReportEditor from "./ReportEditor";
import ComparisonTable from "./ComparisonTable";

type Tab = "edit" | "compare";

async function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const [meta, base64] = dataUrl.split(",");
  const mimeType = meta.match(/data:(.*?);/)?.[1] || file.type || "image/png";
  return { base64, mimeType };
}

export default function CreateReportWorkflow() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{ base64: string; mimeType: string } | null>(null);
  const [data, setData] = useState<ReportData | null>(null);
  const [tab, setTab] = useState<Tab>("edit");
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(f: File) {
    setFile(f);
    setError(null);
    setPreviewUrl(URL.createObjectURL(f));
    setImagePayload(await fileToBase64(f));
  }

  async function runExtract() {
    if (!imagePayload) return;
    setExtracting(true);
    setError(null);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: imagePayload.base64, mimeType: imagePayload.mimeType }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "추출 실패");
      setData(json.data);
      setTab("edit");
    } catch (e) {
      setError(e instanceof Error ? e.message : "추출 중 오류");
    } finally {
      setExtracting(false);
    }
  }

  function startManual() {
    setData(createEmptyReport());
    setError(null);
  }

  async function save() {
    if (!data) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data,
          imageBase64: imagePayload?.base64,
          mimeType: imagePayload?.mimeType,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "저장 실패");
      router.push(`/reports/${json.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장 중 오류");
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 업로드 영역 */}
      <section className="rounded-2xl border border-dashed border-neutral-300 bg-white p-6">
        <h2 className="mb-1 text-lg font-bold">1. 리포트 이미지 업로드</h2>
        <p className="mb-4 text-sm text-neutral-500">
          성장 리포트 이미지를 올리면 AI가 점수를 자동으로 표로 변환합니다. (PNG / JPG)
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <label className="cursor-pointer rounded-lg border border-neutral-300 bg-neutral-50 px-4 py-2 text-sm font-medium hover:bg-neutral-100">
            이미지 선택
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </label>
          {file && <span className="text-sm text-neutral-600">{file.name}</span>}
        </div>

        {previewUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="미리보기"
            className="mt-4 max-h-80 rounded-lg border border-neutral-200 object-contain"
          />
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={runExtract}
            disabled={!imagePayload || extracting}
            className="rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            {extracting ? "AI 분석 중…" : "AI로 자동 추출"}
          </button>
          <button
            onClick={startManual}
            className="rounded-lg border border-neutral-300 px-5 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            수동으로 입력 시작
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
        )}
      </section>

      {/* 편집 + 비교 */}
      {data && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">
              2. 데이터 확인 / 수정
              {averageScore(data) !== null && (
                <span className="ml-2 text-sm font-normal text-neutral-500">
                  이번 달 평균 {averageScore(data)}점
                </span>
              )}
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => setTab("edit")}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
                  tab === "edit" ? "bg-brand text-white" : "bg-neutral-100 text-neutral-600"
                }`}
              >
                표 편집
              </button>
              <button
                onClick={() => setTab("compare")}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
                  tab === "compare" ? "bg-brand text-white" : "bg-neutral-100 text-neutral-600"
                }`}
              >
                이번 달 vs 지난 달
              </button>
            </div>
          </div>

          {tab === "edit" ? (
            <ReportEditor data={data} onChange={setData} />
          ) : (
            <ComparisonTable data={data} />
          )}

          <div className="flex justify-end">
            <button
              onClick={save}
              disabled={saving}
              className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-40"
            >
              {saving ? "저장 중…" : "Supabase에 저장"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
