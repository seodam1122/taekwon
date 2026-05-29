import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import {
  CARD_JSON_SCHEMA,
  CARD_SYSTEM_PROMPT,
  EXTRACT_SYSTEM_PROMPT,
  METADATA_JSON_SCHEMA,
  METADATA_SYSTEM_PROMPT,
  REPORT_JSON_SCHEMA,
} from "@/lib/extract-schema";
import { CATEGORY_TEMPLATE, createEmptyReport } from "@/lib/constants";
import { cropCards, prepareFullImage } from "@/lib/crop";
import type { CategoryData, ReportData, SubMetric, WeeklyScore } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

type CardResult = {
  thisMonthScore: number | null;
  lastMonthScore: number | null;
  targetScore: number | null;
  coachComment: string;
  subMetrics: { name: string; thisMonth: number | null; lastMonth: number | null }[];
  weeklyScores: { week: number; thisMonth: number | null; lastMonth: number | null }[];
};

type MetaResult = Omit<ReportData, "categories">;

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY 가 설정되지 않았습니다. .env.local 을 확인하세요." },
      { status: 500 },
    );
  }

  let imageBase64: string | undefined;
  let mimeType = "image/png";
  try {
    const body = await req.json();
    imageBase64 = body.imageBase64;
    if (body.mimeType) mimeType = body.mimeType;
  } catch {
    return NextResponse.json({ error: "잘못된 요청 본문입니다." }, { status: 400 });
  }
  if (!imageBase64) {
    return NextResponse.json({ error: "이미지가 없습니다." }, { status: 400 });
  }

  const openai = new OpenAI({ apiKey });
  const model = process.env.OPENAI_VISION_MODEL || "gpt-4o";
  const buffer = Buffer.from(imageBase64, "base64");

  // 1순위: 카드별 크롭 분석 (정확도 높음). 실패 시 전체 1회 추출로 폴백.
  try {
    const data = await extractByCards(openai, model, buffer);
    return NextResponse.json({ data });
  } catch (cardErr) {
    console.error("card extraction failed, falling back to whole-image:", cardErr);
    try {
      const data = await extractWholeImage(openai, model, imageBase64, mimeType);
      return NextResponse.json({ data, fallback: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : "추출 중 오류가 발생했습니다.";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }
}

/** 카드별 크롭 + 메타데이터를 병렬로 분석해 합친다. */
async function extractByCards(
  openai: OpenAI,
  model: string,
  buffer: Buffer,
): Promise<ReportData> {
  const [cards, fullImage] = await Promise.all([cropCards(buffer), prepareFullImage(buffer)]);
  if (cards.length !== CATEGORY_TEMPLATE.length) {
    throw new Error("카드 크롭 개수가 예상과 다릅니다.");
  }

  const cardPromises = cards.map((b64, i) => analyzeCard(openai, model, b64, i));
  const metaPromise = analyzeMetadata(openai, model, fullImage);

  const [cardResults, meta] = await Promise.all([Promise.all(cardPromises), metaPromise]);

  const empty = createEmptyReport();
  const categories: CategoryData[] = CATEGORY_TEMPLATE.map((tpl, i) => {
    const r = cardResults[i];
    return {
      name: tpl.name,
      description: tpl.description,
      thisMonthScore: r?.thisMonthScore ?? null,
      lastMonthScore: r?.lastMonthScore ?? null,
      targetScore: r?.targetScore ?? null,
      coachComment: r?.coachComment ?? "",
      subMetrics: tpl.subMetrics.map<SubMetric>((name, j) => ({
        name,
        thisMonth: r?.subMetrics?.[j]?.thisMonth ?? null,
        lastMonth: r?.subMetrics?.[j]?.lastMonth ?? null,
      })),
      weeklyScores: [1, 2, 3, 4].map<WeeklyScore>((week) => {
        const w = r?.weeklyScores?.find((x) => x.week === week);
        return { week, thisMonth: w?.thisMonth ?? null, lastMonth: w?.lastMonth ?? null };
      }),
    };
  });

  return {
    ...empty,
    studentName: meta?.studentName ?? "",
    grade: meta?.grade ?? "",
    reportYear: meta?.reportYear ?? empty.reportYear,
    reportMonth: meta?.reportMonth ?? empty.reportMonth,
    createdDate: meta?.createdDate || empty.createdDate,
    overallGrade: meta?.overallGrade ?? "",
    overallRating: meta?.overallRating ?? 0,
    overallEvaluation: meta?.overallEvaluation ?? "",
    coachComment: meta?.coachComment ?? "",
    parentMessage: meta?.parentMessage ?? "",
    categories,
  };
}

async function analyzeCard(
  openai: OpenAI,
  model: string,
  base64: string,
  index: number,
): Promise<CardResult> {
  const tpl = CATEGORY_TEMPLATE[index];
  const completion = await openai.chat.completions.create({
    model,
    temperature: 0,
    messages: [
      { role: "system", content: CARD_SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text:
              `이 카드는 "${tpl.name}" 항목입니다. 세부 항목(레이더 꼭짓점)은 다음 순서입니다: ` +
              `${tpl.subMetrics.join(", ")}. 이 순서대로 subMetrics 를 채우세요. ` +
              `빨간 실선=이번 달, 회색 점선=지난 달 을 레이더와 라인 차트 모두에서 각각 읽으세요.`,
          },
          {
            type: "image_url",
            image_url: { url: `data:image/png;base64,${base64}`, detail: "high" },
          },
        ],
      },
    ],
    response_format: { type: "json_schema", json_schema: CARD_JSON_SCHEMA },
  });
  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error(`"${tpl.name}" 카드 분석 응답이 비었습니다.`);
  return JSON.parse(content) as CardResult;
}

async function analyzeMetadata(
  openai: OpenAI,
  model: string,
  base64: string,
): Promise<MetaResult> {
  const completion = await openai.chat.completions.create({
    model,
    temperature: 0,
    messages: [
      { role: "system", content: METADATA_SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          { type: "text", text: "이 리포트에서 메타데이터/텍스트 정보를 추출하세요." },
          {
            type: "image_url",
            image_url: { url: `data:image/png;base64,${base64}`, detail: "high" },
          },
        ],
      },
    ],
    response_format: { type: "json_schema", json_schema: METADATA_JSON_SCHEMA },
  });
  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error("메타데이터 분석 응답이 비었습니다.");
  return JSON.parse(content) as MetaResult;
}

/** 폴백: 전체 이미지를 한 번에 추출 */
async function extractWholeImage(
  openai: OpenAI,
  model: string,
  imageBase64: string,
  mimeType: string,
): Promise<ReportData> {
  const completion = await openai.chat.completions.create({
    model,
    temperature: 0,
    messages: [
      { role: "system", content: EXTRACT_SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text:
              "이 성장 리포트 이미지를 JSON으로 추출하세요. 예상 항목/세부항목: " +
              CATEGORY_TEMPLATE.map((c) => `${c.name}(${c.subMetrics.join(", ")})`).join(" / "),
          },
          {
            type: "image_url",
            image_url: { url: `data:${mimeType};base64,${imageBase64}`, detail: "high" },
          },
        ],
      },
    ],
    response_format: { type: "json_schema", json_schema: REPORT_JSON_SCHEMA },
  });
  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error("AI 응답이 비어있습니다.");
  return normalize(JSON.parse(content) as Partial<ReportData>);
}

function normalize(parsed: Partial<ReportData>): ReportData {
  const empty = createEmptyReport();
  return {
    ...empty,
    ...parsed,
    categories:
      parsed.categories && parsed.categories.length > 0
        ? parsed.categories.map((c) => ({
            name: c.name ?? "",
            description: c.description ?? "",
            thisMonthScore: c.thisMonthScore ?? null,
            lastMonthScore: c.lastMonthScore ?? null,
            targetScore: c.targetScore ?? null,
            coachComment: c.coachComment ?? "",
            subMetrics: (c.subMetrics ?? []).map((m) => ({
              name: m.name ?? "",
              thisMonth: m.thisMonth ?? null,
              lastMonth: m.lastMonth ?? null,
            })),
            weeklyScores:
              c.weeklyScores && c.weeklyScores.length > 0
                ? c.weeklyScores.map((w) => ({
                    week: w.week ?? 0,
                    thisMonth: w.thisMonth ?? null,
                    lastMonth: w.lastMonth ?? null,
                  }))
                : [1, 2, 3, 4].map((week) => ({ week, thisMonth: null, lastMonth: null })),
          }))
        : empty.categories,
  };
}
