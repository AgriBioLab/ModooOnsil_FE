/** 작기 상태 */
export type PlanStatus = '미진행' | '진행' | '종료';

/** 작기계획 목록 한 줄 (GET /api/cultivation-plans) */
export interface PlanSummary {
  planId: number;
  planName: string;
  greenhouseId?: number;
  greenhouseName: string;
  cropName: string;
  varietyName: string;
  planStatus: PlanStatus;
  plannedStartDate: string;
  plannedEndDate: string;
  actualStartDate: string | null;
  actualEndDate: string | null;
}

/** 작기계획 상세 */
export interface Plan extends PlanSummary {
  greenhouseId: number;
  cropId: number;
  standardId: number;
  endReason: string | null;
}

export interface PlanInput {
  planName: string;
  greenhouseId: number;
  standardId: number;
  plannedStartDate: string;
  plannedEndDate: string;
}

export interface PlanFilters {
  planName: string;
  planStatus: string;
  greenhouseName: string;
  cropName: string;
  varietyName: string;
}
