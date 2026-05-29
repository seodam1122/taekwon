export interface SubMetric {
  /** 세부 항목 이름 (예: 이동 속도, 밸런스) */
  name: string;
  /** 이번 달 점수 (0-100) */
  thisMonth: number | null;
  /** 지난 달 점수 (0-100) */
  lastMonth: number | null;
}

export interface WeeklyScore {
  /** 주차 (1-4) */
  week: number;
  /** 이번 달 점수 */
  thisMonth: number | null;
  /** 지난 달 점수 */
  lastMonth: number | null;
}

export interface CategoryData {
  /** 항목 이름 (예: 스텝, 돌려차기) */
  name: string;
  /** 항목 설명 */
  description: string;
  /** 이번 달 종합 점수 (레이더 중앙 숫자) */
  thisMonthScore: number | null;
  /** 지난 달 종합 점수 */
  lastMonthScore: number | null;
  /** 목표 점수 */
  targetScore: number | null;
  /** 세부 항목 (레이더 차트 꼭짓점) */
  subMetrics: SubMetric[];
  /** 주차별 점수 (라인 차트) */
  weeklyScores: WeeklyScore[];
  /** 코치 해설 */
  coachComment: string;
}

export interface ReportData {
  studentName: string;
  grade: string;
  reportYear: number | null;
  reportMonth: number | null;
  createdDate: string;
  categories: CategoryData[];
  overallGrade: string;
  /** 별점 (0-5) */
  overallRating: number;
  overallEvaluation: string;
  coachComment: string;
  parentMessage: string;
}

/** Supabase reports 테이블의 한 행 */
export interface ReportRow {
  id: string;
  student_name: string;
  grade: string | null;
  report_year: number | null;
  report_month: number | null;
  created_date: string | null;
  image_url: string | null;
  overall_grade: string | null;
  overall_rating: number | null;
  data: ReportData;
  created_at: string;
  updated_at: string;
}

/** 비교 결과 한 줄 */
export interface ComparisonRow {
  label: string;
  /** 'category' = 항목 종합, 'metric' = 세부 항목 */
  kind: "category" | "metric";
  /** 항목 그룹 이름 (세부 항목이 어느 카테고리에 속하는지) */
  group: string;
  thisMonth: number | null;
  lastMonth: number | null;
  target: number | null;
  /** 이번 달 - 지난 달 */
  delta: number | null;
}
