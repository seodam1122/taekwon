"use client";

import type { ReportData } from "@/lib/types";
import { buildComparison } from "@/lib/compare";

function DeltaBadge({ delta }: { delta: number | null }) {
  if (delta === null) {
    return <span className="text-neutral-400">—</span>;
  }
  if (delta > 0) {
    return <span className="font-semibold text-emerald-600">▲ +{delta}</span>;
  }
  if (delta < 0) {
    return <span className="font-semibold text-rose-600">▼ {delta}</span>;
  }
  return <span className="text-neutral-500">0</span>;
}

export default function ComparisonTable({ data }: { data: ReportData }) {
  const rows = buildComparison(data);

  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-neutral-200 bg-neutral-50 text-left text-neutral-600">
            <th className="px-4 py-3 font-semibold">항목 / 세부 항목</th>
            <th className="px-4 py-3 text-center font-semibold">이번 달</th>
            <th className="px-4 py-3 text-center font-semibold">지난 달</th>
            <th className="px-4 py-3 text-center font-semibold">증감</th>
            <th className="px-4 py-3 text-center font-semibold">목표</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={`${row.group}-${row.label}-${i}`}
              className={
                row.kind === "category"
                  ? "border-t-2 border-neutral-200 bg-neutral-50/60 font-semibold"
                  : "border-t border-neutral-100"
              }
            >
              <td className={row.kind === "metric" ? "px-4 py-2 pl-8 text-neutral-600" : "px-4 py-2.5"}>
                {row.kind === "metric" && <span className="mr-1 text-neutral-300">└</span>}
                {row.label}
              </td>
              <td className="px-4 py-2 text-center tabular-nums">{fmt(row.thisMonth)}</td>
              <td className="px-4 py-2 text-center tabular-nums text-neutral-500">{fmt(row.lastMonth)}</td>
              <td className="px-4 py-2 text-center tabular-nums">
                <DeltaBadge delta={row.delta} />
              </td>
              <td className="px-4 py-2 text-center tabular-nums text-neutral-400">{fmt(row.target)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function fmt(v: number | null): string {
  return v === null ? "—" : String(v);
}
