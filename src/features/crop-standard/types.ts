/** 품목·품종 선택지 (GET /api/crops) */
export interface Crop {
  cropId: number;
  cropName: string;
  varietyName: string;
}

/** 품목의 생육단계별 재배 기준 (GET /api/crops/{cropId}/standards). 생육단계 순서대로 온다. */
export interface CropStandard extends Crop {
  standardId: number;
  growthStage: string;
  stageOrder: number;
  stageDurationDays: number;
}

/** '딸기 · 설향' */
export const cropLabel = (crop: { cropName?: string | null; varietyName?: string | null }) =>
  [crop.cropName, crop.varietyName].filter(Boolean).join(' · ');
