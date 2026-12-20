/** 온실 (BE Greenhouse) */
export interface Greenhouse {
  greenhouseId: number;
  greenhouseName: string;
  /** 단동 | 연동 */
  greenhouseType: string | null;
  /** 유리 | 비닐 */
  coverType: string | null;
  buildingCount: number | null;
  /** 측고(m) */
  sideHeight: number | null;
  /** 폭(m) */
  width: number | null;
  /** 길이(m) */
  length: number | null;
  /** 등록 면적(㎡) */
  registeredArea: number | null;
  /** 수태 | 코코피트 */
  mediumType: string | null;
  greenhouseImageUrl: string | null;
}

export type GreenhouseInput = Omit<Greenhouse, 'greenhouseId'>;

export interface GreenhouseFilters {
  greenhouseName: string;
  greenhouseType: string;
  coverType: string;
  mediumType: string;
}
