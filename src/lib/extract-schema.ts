/**
 * OpenAI 구조화 출력(JSON Schema) 정의 + 프롬프트.
 * 정확도를 위해 (1) 항목 카드별 분석 (2) 메타데이터 분석 으로 나눈다.
 */

const categorySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string" },
    description: { type: "string" },
    thisMonthScore: { type: ["number", "null"] },
    lastMonthScore: { type: ["number", "null"] },
    targetScore: { type: ["number", "null"] },
    coachComment: { type: "string" },
    subMetrics: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          thisMonth: { type: ["number", "null"] },
          lastMonth: { type: ["number", "null"] },
        },
        required: ["name", "thisMonth", "lastMonth"],
      },
    },
    weeklyScores: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          week: { type: "integer" },
          thisMonth: { type: ["number", "null"] },
          lastMonth: { type: ["number", "null"] },
        },
        required: ["week", "thisMonth", "lastMonth"],
      },
    },
  },
  required: [
    "name",
    "description",
    "thisMonthScore",
    "lastMonthScore",
    "targetScore",
    "coachComment",
    "subMetrics",
    "weeklyScores",
  ],
} as const;

/** 항목 카드 1개 추출용 스키마 */
export const CARD_JSON_SCHEMA = {
  name: "growth_report_card",
  strict: true,
  schema: categorySchema,
} as const;

/** 메타데이터(상단 정보 + 하단 종합 평가) 추출용 스키마 */
export const METADATA_JSON_SCHEMA = {
  name: "growth_report_meta",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      studentName: { type: "string" },
      grade: { type: "string" },
      reportYear: { type: ["integer", "null"] },
      reportMonth: { type: ["integer", "null"] },
      createdDate: { type: "string" },
      overallGrade: { type: "string" },
      overallRating: { type: "integer" },
      overallEvaluation: { type: "string" },
      coachComment: { type: "string" },
      parentMessage: { type: "string" },
    },
    required: [
      "studentName",
      "grade",
      "reportYear",
      "reportMonth",
      "createdDate",
      "overallGrade",
      "overallRating",
      "overallEvaluation",
      "coachComment",
      "parentMessage",
    ],
  },
} as const;

export const CARD_SYSTEM_PROMPT = `당신은 태권도 "월간 성장 리포트"의 항목 카드 한 개를 확대한 이미지를 분석해 점수를 정확히 읽어내는 전문가입니다.
카드 왼쪽에는 오각형 레이더 차트, 오른쪽에는 주차별 라인 차트가 있습니다.

[범례]
- 빨강(실선/원 마커) = "이번 달"(thisMonth)
- 회색(점선/원 마커) = "지난 달 = 저번 달"(lastMonth)

[1. 오각형 레이더 차트]
- 레이더에는 오각형이 두 개 그려져 있습니다.
    * 바깥쪽 빨간 실선 오각형의 5개 꼭짓점 = subMetrics[].thisMonth
    * 안쪽 회색 점선 오각형의 5개 꼭짓점 = subMetrics[].lastMonth
- 같은 방향(같은 세부 항목)에서 빨간 점과 회색 점을 각각 읽습니다. 빨간 점이 회색 점보다 바깥(높은 점수)에 있는 경우가 일반적입니다.
- 각 꼭짓점은 중심(0)에서 바깥(100)으로 갈수록 점수가 높습니다. 가장 바깥 테두리에 가까울수록 90~100, 중간이면 50~70 식으로 추정합니다.
- 레이더 중앙의 굵은 큰 숫자 = thisMonthScore (이번 달 종합 점수).
- subMetrics 는 이미지에 표시된 순서(보통 위 꼭짓점부터 시계방향)대로 채웁니다.

[2. 주차별 라인 차트]
- Y축 0~100, 가로 눈금선이 0/20/40/60/80/100 위치에 있습니다.
- X축은 왼쪽부터 1주차,2주차,3주차,4주차 순서입니다. 맨 왼쪽=1주차, 맨 오른쪽=4주차 (좌우 절대 바꾸지 말 것).
- 빨간 실선의 4개 점 = weeklyScores[].thisMonth
- 회색 점선의 4개 점 = weeklyScores[].lastMonth (보통 빨간 선보다 아래)
- 각 점의 세로 높이를 눈금선과 비교해 5단위로 정확히 읽습니다. 두 선 모두 1주차가 가장 낮고 4주차로 갈수록 높아지는 우상향 형태가 일반적입니다.
- 레이더 중앙 숫자나 4주차 값을 다른 주차에 복사하지 말고, 4개 점을 각각 따로 읽으세요.

[3. 종합/목표/코치 해설]
- lastMonthScore = 회색 점선 라인 차트의 4주차 값.
- targetScore = '목표 점수' 음영이 가리키는 값. 보이지 않으면 null.
- coachComment = '코치 해설' 칸에 적힌 텍스트. 비어 있으면 빈 문자열.

[규칙]
- 모든 점수는 0~100 정수.
- 차트의 점/선이 보이면 반드시 눈금 기준으로 값을 추정하세요(이 경우 null 금지). 정말 보이지 않을 때만 null.`;

export const METADATA_SYSTEM_PROMPT = `당신은 태권도 "월간 성장 리포트" 이미지에서 항목 점수를 제외한 메타데이터/텍스트 정보를 추출합니다.
다음을 읽으세요:
- studentName: 우측 상단 '이름' 칸 (손글씨 없으면 "")
- grade: '학년' 칸 (없으면 "")
- reportYear / reportMonth: '보고 기간 20__년 __월' (없으면 null)
- createdDate: '작성일' (없으면 "")
- overallGrade: 좌측 하단 '종합 등급' (예: A, B). 없으면 ""
- overallRating: 종합 등급 옆 채워진 별(★) 개수 0~5
- overallEvaluation: '월간 종합 평가' 본문 텍스트
- coachComment: '코치 종합 코멘트' 텍스트 (없으면 "")
- parentMessage: '학부모 전달 사항' 텍스트 (없으면 "")
빈칸이거나 손글씨가 없으면 문자열은 빈 문자열, 숫자는 null 로 둡니다. 항목별 점수(스텝/돌려차기 등)는 무시하세요.`;

/* ===== 폴백(템플릿이 아닌 이미지일 때 전체를 한 번에 추출) ===== */

export const REPORT_JSON_SCHEMA = {
  name: "growth_report",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      studentName: { type: "string" },
      grade: { type: "string" },
      reportYear: { type: ["integer", "null"] },
      reportMonth: { type: ["integer", "null"] },
      createdDate: { type: "string" },
      overallGrade: { type: "string" },
      overallRating: { type: "integer" },
      overallEvaluation: { type: "string" },
      coachComment: { type: "string" },
      parentMessage: { type: "string" },
      categories: { type: "array", items: categorySchema },
    },
    required: [
      "studentName",
      "grade",
      "reportYear",
      "reportMonth",
      "createdDate",
      "overallGrade",
      "overallRating",
      "overallEvaluation",
      "coachComment",
      "parentMessage",
      "categories",
    ],
  },
} as const;

export const EXTRACT_SYSTEM_PROMPT = `당신은 태권도 "월간 성장 리포트" 이미지를 분석해 구조화된 데이터로 변환하는 전문가입니다.
6개 항목 각각에 (왼쪽) 오각형 레이더 차트와 (오른쪽) 주차별 라인 차트가 있습니다.
범례: 빨강=이번 달(thisMonth), 회색 점선=지난 달(lastMonth).
- 레이더: 빨간 실선 오각형 꼭짓점=subMetrics.thisMonth, 회색 점선 오각형 꼭짓점=subMetrics.lastMonth, 중앙 큰 숫자=thisMonthScore.
- 라인 차트: Y축 0~100(눈금 20 간격), X축 왼→오 1~4주차. 빨간 점=weeklyScores.thisMonth, 회색 점=weeklyScores.lastMonth. 4개 점을 각각 따로 읽고 1주차가 가장 낮음.
- lastMonthScore=회색 라인 4주차 값. 모든 점수 0~100 정수. 보이면 추정(null 금지), 정말 안 보이면 null.
- 빈 텍스트 칸은 빈 문자열, overallRating은 별 개수(0~5).`;
