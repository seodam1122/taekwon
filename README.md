# 성장 리포트 변환기

태권도 **월간 성장 리포트** 이미지를 업로드하면 AI(OpenAI Vision)가 점수를 **표 데이터**로 변환하고,
**이번 달 vs 지난 달** 점수를 자동으로 비교한 뒤 **Supabase**에 저장/조회할 수 있는 웹앱입니다.

## 기술 스택

- **Next.js 16** (App Router) + **React 19**
- **TypeScript**
- **Tailwind CSS v4**
- **Supabase** (PostgreSQL + Storage)
- **OpenAI** (이미지 → 구조화 데이터 추출)

## 주요 기능

1. 리포트 이미지 업로드 → AI 자동 추출 (또는 수동 입력)
2. 추출된 점수를 항목/세부 항목별 표로 확인·수정
3. 이번 달 / 지난 달 점수 비교 (항목·세부 항목별 증감 표시)
4. Supabase에 저장 (원본 이미지는 Storage, 데이터는 PostgreSQL `jsonb`)
5. 저장된 리포트 목록 / 상세 보기 / 편집 / 삭제

---

## 설정 방법

### 1. 의존성 설치

```bash
npm install
```

### 2. Supabase 프로젝트 만들기

1. <https://supabase.com> 에서 새 프로젝트를 생성합니다.
2. 좌측 **SQL Editor** 에서 `supabase/schema.sql` 내용을 붙여넣고 실행합니다.
   - `reports` 테이블, 인덱스, RLS 정책, `reports` Storage 버킷이 생성됩니다.
3. **Project Settings → API** 에서 아래 값을 확인합니다.
   - `Project URL`
   - `anon public` 키
   - `service_role` 키 (서버 전용, 절대 노출 금지)

### 3. OpenAI API 키 발급

<https://platform.openai.com/api-keys> 에서 키를 발급합니다. (기본 모델: `gpt-4o`)

### 4. 환경변수 설정

`.env.example` 을 복사해 `.env.local` 을 만들고 값을 채웁니다.

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
OPENAI_API_KEY=sk-...
OPENAI_VISION_MODEL=gpt-4o
```

### 5. 개발 서버 실행

```bash
npm run dev
```

→ <http://localhost:3000>

---

## 폴더 구조

```
src/
  app/
    page.tsx                 # 새 리포트 (업로드 → 추출 → 저장)
    reports/page.tsx         # 저장된 리포트 목록
    reports/[id]/page.tsx    # 리포트 상세 / 비교 / 편집
    api/
      extract/route.ts       # OpenAI Vision 추출
      reports/route.ts       # 목록(GET) / 저장(POST)
      reports/[id]/route.ts  # 조회/수정/삭제
  components/
    CreateReportWorkflow.tsx # 업로드+추출+저장 흐름
    ReportEditor.tsx         # 표 편집기
    ComparisonTable.tsx      # 이번 달/지난 달 비교표
    ReportDetailView.tsx     # 상세 보기/편집
  lib/
    types.ts                 # 데이터 타입
    constants.ts             # 항목 템플릿
    compare.ts               # 비교 로직
    extract-schema.ts        # AI 추출 JSON 스키마/프롬프트
    supabase/server.ts       # 서버 Supabase 클라이언트
supabase/
  schema.sql                 # DB/Storage 스키마
```

## 참고

- AI 추출은 차트에서 점수를 **추정**하므로, 저장 전 표 편집 화면에서 값을 확인·수정하는 것을 권장합니다.
- 추출이 부정확하거나 OpenAI 키가 없으면 **수동으로 입력 시작** 버튼으로 빈 템플릿부터 작성할 수 있습니다.
