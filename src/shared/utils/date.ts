// 날짜는 화면과 API 모두 'YYYY-MM-DD' 문자열로 다룬다. 일시는 'YYYY-MM-DDTHH:mm:ss'.

const pad2 = (value: number) => String(value).padStart(2, '0');

/** Date → 'YYYY-MM-DD' (브라우저 시간 기준) */
export function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** 오늘 날짜 'YYYY-MM-DD' (한국 시간 기준) */
export function todayIso() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
}

/** '2026-12-20T09:30:00' → '2026-12-20'. 값이 없으면 '' */
export function dateOnly(value: string | null | undefined) {
  return value ? String(value).slice(0, 10) : '';
}

/** '2026-12-20T09:30:00' → '2026-12-20 09:30'. 값이 없으면 fallback */
export function dateTime(value: string | null | undefined, fallback = '—') {
  return value ? String(value).replace('T', ' ').slice(0, 16) : fallback;
}

/** 시작~종료 기간 표시. 둘 다 없으면 '—' */
export function period(start: string | null | undefined, end: string | null | undefined) {
  if (!start && !end) return '—';
  return `${dateOnly(start) || '—'} ~ ${dateOnly(end) || '—'}`;
}

/** 'YYYY-MM-DD' → 그 달의 1일 Date */
export function monthOf(iso: string) {
  const [year, month] = iso.split('-').map(Number);
  return new Date(year, month - 1, 1);
}

/** 달을 delta만큼 옮긴 1일 Date */
export function addMonths(month: Date, delta: number) {
  return new Date(month.getFullYear(), month.getMonth() + delta, 1);
}

/** 달력 한 달 칸 (앞뒤 달 날짜 포함, 일요일 시작). 각 칸은 'YYYY-MM-DD' */
export function monthGrid(month: Date, weeks?: number) {
  const year = month.getFullYear();
  const index = month.getMonth();
  const firstWeekday = new Date(year, index, 1).getDay();
  const daysInMonth = new Date(year, index + 1, 0).getDate();
  const cellCount = weeks ? weeks * 7 : Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  return Array.from({ length: cellCount }, (_, offset) => {
    const date = new Date(year, index, 1 - firstWeekday + offset);
    return { iso: toIsoDate(date), day: date.getDate(), inMonth: date.getMonth() === index };
  });
}

export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
