/** 값이 비어 있으면 '—'를 보여 준다. */
export function orDash(value: string | number | null | undefined) {
  return value === null || value === undefined || value === '' ? '—' : String(value);
}

/** 숫자 뒤에 단위를 붙인다. 값이 없으면 '—'. 예) withUnit(3, '동') → '3동' */
export function withUnit(value: number | null | undefined, unit: string) {
  return value === null || value === undefined ? '—' : `${value}${unit}`;
}

/** 목록 필터 선택지: 빈 값과 중복을 빼고 가나다순으로 정렬한다. */
export function uniqueSorted(values: Array<string | null | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value?.trim())))].sort((a, b) => a.localeCompare(b, 'ko'));
}

/** 검색 조건 객체에서 값이 들어 있는 항목 수 */
export function countActive(values: object) {
  return Object.values(values).filter(Boolean).length;
}
