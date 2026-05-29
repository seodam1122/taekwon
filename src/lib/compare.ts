import type { ComparisonRow, ReportData } from "./types";

/**
 * 리포트 한 건의 "이번 달" vs "지난 달" 점수를 항목/세부항목 단위로 정리한다.
 * (성장 리포트는 그 자체에 이번 달·지난 달 점수를 함께 담고 있으므로 단일 리포트에서 비교가 가능하다.)
 */
export function buildComparison(data: ReportData): ComparisonRow[] {
  const rows: ComparisonRow[] = [];

  for (const category of data.categories) {
    rows.push({
      label: category.name,
      kind: "category",
      group: category.name,
      thisMonth: category.thisMonthScore,
      lastMonth: category.lastMonthScore,
      target: category.targetScore,
      delta: diff(category.thisMonthScore, category.lastMonthScore),
    });

    for (const metric of category.subMetrics) {
      rows.push({
        label: metric.name,
        kind: "metric",
        group: category.name,
        thisMonth: metric.thisMonth,
        lastMonth: metric.lastMonth,
        target: null,
        delta: diff(metric.thisMonth, metric.lastMonth),
      });
    }
  }

  return rows;
}

function diff(a: number | null, b: number | null): number | null {
  if (a === null || b === null) return null;
  return a - b;
}

/** 두 저장 리포트(이전/현재) 항목 점수를 비교한다. */
export function compareTwoReports(current: ReportData, previous: ReportData): ComparisonRow[] {
  const prevByName = new Map(previous.categories.map((c) => [c.name, c]));
  return current.categories.map((c) => {
    const prev = prevByName.get(c.name);
    const prevScore = prev?.thisMonthScore ?? null;
    return {
      label: c.name,
      kind: "category" as const,
      group: c.name,
      thisMonth: c.thisMonthScore,
      lastMonth: prevScore,
      target: c.targetScore,
      delta: diff(c.thisMonthScore, prevScore),
    };
  });
}

/** 평균 점수 (null 제외) */
export function averageScore(data: ReportData): number | null {
  const scores = data.categories
    .map((c) => c.thisMonthScore)
    .filter((s): s is number => s !== null);
  if (scores.length === 0) return null;
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
}
