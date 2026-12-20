import type { Greenhouse, GreenhouseInput } from './types';

/** 온실 등록·수정 폼 값. 입력칸 값이므로 모두 문자열이다. */
export interface GreenhouseForm {
  greenhouseName: string;
  greenhouseType: string;
  coverType: string;
  buildingCount: string;
  mediumType: string;
  sideHeight: string;
  width: string;
  length: string;
  registeredArea: string;
  greenhouseImageUrl: string;
}

export const NEW_GREENHOUSE: GreenhouseForm = {
  greenhouseName: '',
  greenhouseType: '단동',
  coverType: '비닐',
  buildingCount: '1',
  mediumType: '수태',
  sideHeight: '',
  width: '',
  length: '',
  registeredArea: '',
  greenhouseImageUrl: '',
};

const text = (value: number | string | null | undefined) => (value === null || value === undefined ? '' : String(value));

export function toForm(house: Greenhouse): GreenhouseForm {
  return {
    greenhouseName: house.greenhouseName || '',
    greenhouseType: house.greenhouseType || '',
    coverType: house.coverType || '',
    buildingCount: text(house.buildingCount),
    mediumType: house.mediumType || '',
    sideHeight: text(house.sideHeight),
    width: text(house.width),
    length: text(house.length),
    registeredArea: text(house.registeredArea),
    greenhouseImageUrl: house.greenhouseImageUrl || '',
  };
}

/** 등록 면적 자동 계산: 폭 × 길이 × 동 수 (소수 둘째 자리까지). 계산할 수 없으면 '' */
export function calculateArea(form: GreenhouseForm) {
  const width = Number(form.width);
  const length = Number(form.length);
  const count = Number(form.buildingCount || 1);
  return width > 0 && length > 0 && count > 0 ? String(Math.round(width * length * count * 100) / 100) : '';
}

const toNumber = (value: string) => (value.trim() === '' ? null : Number(value));

/** 폼 값을 검사해 API 요청 값으로 바꾼다. 문제가 있으면 { error } */
export function toInput(form: GreenhouseForm): { input: GreenhouseInput } | { error: string } {
  const greenhouseName = form.greenhouseName.trim();
  if (!greenhouseName) return { error: '온실명을 입력하세요.' };

  const buildingCount = toNumber(form.buildingCount);
  if (buildingCount !== null && (Number.isNaN(buildingCount) || buildingCount < 1)) {
    return { error: '동 수는 1 이상이어야 합니다.' };
  }
  const sizes = [form.sideHeight, form.width, form.length, form.registeredArea].map(toNumber);
  if (sizes.some(size => size !== null && (Number.isNaN(size) || size < 0))) {
    return { error: '규격 및 면적은 0 이상의 숫자여야 합니다.' };
  }
  const [sideHeight, width, length, registeredArea] = sizes;

  return {
    input: {
      greenhouseName,
      greenhouseType: form.greenhouseType,
      coverType: form.coverType,
      buildingCount,
      sideHeight,
      width,
      length,
      registeredArea,
      mediumType: form.mediumType,
      greenhouseImageUrl: form.greenhouseImageUrl.trim(),
    },
  };
}
