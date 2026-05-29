import type { CategoryData, ReportData } from "./types";

/**
 * 성장 리포트 템플릿. AI 추출 실패 시 또는 수동 입력 시작점으로 사용한다.
 * 이미지의 6개 항목과 세부 항목 구조를 그대로 반영했다.
 */
export const CATEGORY_TEMPLATE: { name: string; description: string; subMetrics: string[] }[] = [
  {
    name: "스텝",
    description: "이동 속도, 밸런스, 거리 조절 능력",
    subMetrics: ["이동 속도", "밸런스", "거리 조절", "반응 속도", "전환 능력"],
  },
  {
    name: "돌려차기",
    description: "회전력, 임팩트, 정확성, 실전 연결 능력",
    subMetrics: ["회전력", "임팩트", "정확성", "실전 연결", "균형 유지"],
  },
  {
    name: "컷트발차기",
    description: "차단 능력, 거리 제어, 타이밍",
    subMetrics: ["차단 능력", "거리 제어", "타이밍", "정확성", "연계 활용"],
  },
  {
    name: "수비 특기기술",
    description: "방어 전략, 반응 속도, 상황 대응 능력",
    subMetrics: ["방어 전략", "반응 속도", "상황 대응", "회피 능력", "카운터 대응"],
  },
  {
    name: "공격 특기기술",
    description: "공격 연결, 타이밍, 연계 기술, 결정력",
    subMetrics: ["공격 연결", "타이밍", "연계 기술", "결정력", "다양성"],
  },
  {
    name: "전자호구 응용",
    description: "전자호구 활용, 데이터 분석, 경기 운영",
    subMetrics: ["득점 효율", "상황 판단", "데이터 분석", "경기 운영", "전략 활용"],
  },
];

export function createEmptyCategory(template: (typeof CATEGORY_TEMPLATE)[number]): CategoryData {
  return {
    name: template.name,
    description: template.description,
    thisMonthScore: null,
    lastMonthScore: null,
    targetScore: null,
    subMetrics: template.subMetrics.map((name) => ({ name, thisMonth: null, lastMonth: null })),
    weeklyScores: [1, 2, 3, 4].map((week) => ({ week, thisMonth: null, lastMonth: null })),
    coachComment: "",
  };
}

export function createEmptyReport(): ReportData {
  const now = new Date();
  return {
    studentName: "",
    grade: "",
    reportYear: now.getFullYear(),
    reportMonth: now.getMonth() + 1,
    createdDate: now.toISOString().slice(0, 10),
    categories: CATEGORY_TEMPLATE.map(createEmptyCategory),
    overallGrade: "",
    overallRating: 0,
    overallEvaluation: "",
    coachComment: "",
    parentMessage: "",
  };
}
