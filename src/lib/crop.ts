import sharp from "sharp";

/**
 * GOLD SHOT "월간 성장 리포트" 템플릿의 6개 항목 카드 위치 (이미지 너비/높이 대비 비율).
 * 3열 × 2행 그리드. (좌상단부터 행 우선 순서로 01~06 항목)
 * 보정(calibration)으로 확정한 값.
 */
export const CARD_COLS: [number, number][] = [
  [0.018, 0.335],
  [0.345, 0.662],
  [0.672, 0.992],
];
export const CARD_ROWS: [number, number][] = [
  [0.142, 0.452],
  [0.455, 0.785],
];

/**
 * 전체 리포트 이미지에서 6개 항목 카드를 잘라 확대한 PNG(base64) 배열을 반환한다.
 * 반환 순서는 01~06 (행 우선).
 */
export async function cropCards(buffer: Buffer): Promise<string[]> {
  const meta = await sharp(buffer).metadata();
  const W = meta.width;
  const H = meta.height;
  if (!W || !H) throw new Error("이미지 크기를 읽을 수 없습니다.");

  const crops: string[] = [];
  for (const [y0, y1] of CARD_ROWS) {
    for (const [x0, x1] of CARD_COLS) {
      const left = Math.round(x0 * W);
      const top = Math.round(y0 * H);
      const width = Math.round(x1 * W) - left;
      const height = Math.round(y1 * H) - top;
      const out = await sharp(buffer)
        .extract({ left, top, width, height })
        // 작은 차트의 픽셀을 키워 모델이 읽기 쉽게 확대
        .resize({ width: 1000, withoutEnlargement: false })
        .png()
        .toBuffer();
      crops.push(out.toString("base64"));
    }
  }
  return crops;
}

/** 메타데이터(이름/등급/별점 등) 읽기용으로 전체 이미지를 적당히 리사이즈한 PNG(base64). */
export async function prepareFullImage(buffer: Buffer): Promise<string> {
  const out = await sharp(buffer).resize({ width: 1200, withoutEnlargement: true }).png().toBuffer();
  return out.toString("base64");
}
