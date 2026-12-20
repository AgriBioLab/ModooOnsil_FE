export type CertificationState = 'certified' | 'pending' | 'none';

/** BE의 예전 값 '인증중'을 화면 표기 '인증 대기중'으로 맞춘다. */
export function normalizeCertification(value: string | null | undefined) {
  return value === '인증중' ? '인증 대기중' : value || '';
}

/** 헤더·메뉴에 보여 줄 인증 배지 글자와 상태 */
export function certificationBadge(value: string | null | undefined): { label: string; state?: CertificationState } {
  const certification = normalizeCertification(value);
  if (!certification) return { label: '' };
  if (certification === '인증') return { label: '농업경영체 인증회원', state: 'certified' };
  if (certification === '인증 대기중') return { label: certification, state: 'pending' };
  return { label: certification, state: 'none' };
}
