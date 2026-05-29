"use client";

import type { CategoryData, ReportData, SubMetric, WeeklyScore } from "@/lib/types";

interface Props {
  data: ReportData;
  onChange: (data: ReportData) => void;
}

function NumberCell({
  value,
  onChange,
  placeholder = "—",
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="number"
      min={0}
      max={100}
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(e) => {
        const v = e.target.value;
        onChange(v === "" ? null : Math.max(0, Math.min(100, Number(v))));
      }}
      className="w-16 rounded-md border border-neutral-200 px-2 py-1 text-center text-sm tabular-nums focus:border-brand focus:outline-none"
    />
  );
}

function TextField({
  label,
  value,
  onChange,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1 text-sm ${className}`}>
      <span className="font-medium text-neutral-600">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-neutral-200 px-3 py-1.5 focus:border-brand focus:outline-none"
      />
    </label>
  );
}

export default function ReportEditor({ data, onChange }: Props) {
  function update(patch: Partial<ReportData>) {
    onChange({ ...data, ...patch });
  }

  function updateCategory(index: number, patch: Partial<CategoryData>) {
    const categories = data.categories.map((c, i) => (i === index ? { ...c, ...patch } : c));
    onChange({ ...data, categories });
  }

  function updateSubMetric(ci: number, mi: number, patch: Partial<SubMetric>) {
    const subMetrics = data.categories[ci].subMetrics.map((m, i) =>
      i === mi ? { ...m, ...patch } : m,
    );
    updateCategory(ci, { subMetrics });
  }

  function updateWeekly(ci: number, wi: number, patch: Partial<WeeklyScore>) {
    const weeklyScores = data.categories[ci].weeklyScores.map((w, i) =>
      i === wi ? { ...w, ...patch } : w,
    );
    updateCategory(ci, { weeklyScores });
  }

  return (
    <div className="flex flex-col gap-8">
      {/* 기본 정보 */}
      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h3 className="mb-4 text-base font-bold">기본 정보</h3>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <TextField label="이름" value={data.studentName} onChange={(v) => update({ studentName: v })} />
          <TextField label="학년" value={data.grade} onChange={(v) => update({ grade: v })} />
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-600">보고 연도</span>
            <NumberCell
              value={data.reportYear}
              onChange={(v) => update({ reportYear: v })}
              placeholder="2026"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-600">보고 월</span>
            <NumberCell value={data.reportMonth} onChange={(v) => update({ reportMonth: v })} />
          </label>
          <TextField label="작성일" value={data.createdDate} onChange={(v) => update({ createdDate: v })} />
          <TextField
            label="종합 등급"
            value={data.overallGrade}
            onChange={(v) => update({ overallGrade: v })}
          />
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-600">별점 (0-5)</span>
            <NumberCell value={data.overallRating} onChange={(v) => update({ overallRating: v ?? 0 })} />
          </label>
        </div>
      </section>

      {/* 항목별 점수 */}
      {data.categories.map((cat, ci) => (
        <section key={ci} className="rounded-xl border border-neutral-200 bg-white p-5">
          <div className="mb-4 flex flex-wrap items-end gap-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand text-sm font-bold text-white">
              {String(ci + 1).padStart(2, "0")}
            </span>
            <TextField label="항목" value={cat.name} onChange={(v) => updateCategory(ci, { name: v })} />
            <TextField
              label="설명"
              value={cat.description}
              onChange={(v) => updateCategory(ci, { description: v })}
              className="flex-1 min-w-[200px]"
            />
          </div>

          <div className="mb-4 grid grid-cols-3 gap-4 rounded-lg bg-neutral-50 p-3">
            <label className="flex flex-col items-center gap-1 text-sm">
              <span className="font-medium text-neutral-600">이번 달 종합</span>
              <NumberCell
                value={cat.thisMonthScore}
                onChange={(v) => updateCategory(ci, { thisMonthScore: v })}
              />
            </label>
            <label className="flex flex-col items-center gap-1 text-sm">
              <span className="font-medium text-neutral-600">지난 달 종합</span>
              <NumberCell
                value={cat.lastMonthScore}
                onChange={(v) => updateCategory(ci, { lastMonthScore: v })}
              />
            </label>
            <label className="flex flex-col items-center gap-1 text-sm">
              <span className="font-medium text-neutral-600">목표</span>
              <NumberCell
                value={cat.targetScore}
                onChange={(v) => updateCategory(ci, { targetScore: v })}
              />
            </label>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {/* 세부 항목 */}
            <div>
              <h4 className="mb-2 text-sm font-semibold text-neutral-700">세부 항목 (레이더)</h4>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-neutral-500">
                    <th className="py-1 text-left font-medium">항목</th>
                    <th className="py-1 text-center font-medium">이번 달</th>
                    <th className="py-1 text-center font-medium">지난 달</th>
                  </tr>
                </thead>
                <tbody>
                  {cat.subMetrics.map((m, mi) => (
                    <tr key={mi}>
                      <td className="py-1">
                        <input
                          value={m.name}
                          onChange={(e) => updateSubMetric(ci, mi, { name: e.target.value })}
                          className="w-full rounded-md border border-transparent px-1 py-0.5 hover:border-neutral-200 focus:border-brand focus:outline-none"
                        />
                      </td>
                      <td className="py-1 text-center">
                        <NumberCell
                          value={m.thisMonth}
                          onChange={(v) => updateSubMetric(ci, mi, { thisMonth: v })}
                        />
                      </td>
                      <td className="py-1 text-center">
                        <NumberCell
                          value={m.lastMonth}
                          onChange={(v) => updateSubMetric(ci, mi, { lastMonth: v })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 주차별 */}
            <div>
              <h4 className="mb-2 text-sm font-semibold text-neutral-700">주차별 점수 (라인)</h4>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-neutral-500">
                    <th className="py-1 text-left font-medium">주차</th>
                    <th className="py-1 text-center font-medium">이번 달</th>
                    <th className="py-1 text-center font-medium">지난 달</th>
                  </tr>
                </thead>
                <tbody>
                  {cat.weeklyScores.map((w, wi) => (
                    <tr key={wi}>
                      <td className="py-1 text-neutral-600">{w.week}주차</td>
                      <td className="py-1 text-center">
                        <NumberCell
                          value={w.thisMonth}
                          onChange={(v) => updateWeekly(ci, wi, { thisMonth: v })}
                        />
                      </td>
                      <td className="py-1 text-center">
                        <NumberCell
                          value={w.lastMonth}
                          onChange={(v) => updateWeekly(ci, wi, { lastMonth: v })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <label className="mt-4 flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-600">코치 해설</span>
            <textarea
              value={cat.coachComment}
              onChange={(e) => updateCategory(ci, { coachComment: e.target.value })}
              rows={2}
              className="rounded-md border border-neutral-200 px-3 py-2 focus:border-brand focus:outline-none"
            />
          </label>
        </section>
      ))}

      {/* 종합 평가 */}
      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h3 className="mb-4 text-base font-bold">종합 평가</h3>
        <div className="grid gap-4">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-600">월간 종합 평가</span>
            <textarea
              value={data.overallEvaluation}
              onChange={(e) => update({ overallEvaluation: e.target.value })}
              rows={2}
              className="rounded-md border border-neutral-200 px-3 py-2 focus:border-brand focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-600">코치 종합 코멘트</span>
            <textarea
              value={data.coachComment}
              onChange={(e) => update({ coachComment: e.target.value })}
              rows={2}
              className="rounded-md border border-neutral-200 px-3 py-2 focus:border-brand focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-600">학부모 전달 사항</span>
            <textarea
              value={data.parentMessage}
              onChange={(e) => update({ parentMessage: e.target.value })}
              rows={2}
              className="rounded-md border border-neutral-200 px-3 py-2 focus:border-brand focus:outline-none"
            />
          </label>
        </div>
      </section>
    </div>
  );
}
