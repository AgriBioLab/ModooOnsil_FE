/** 로그인한 회원 정보 (GET /api/auth/me 응답) */
export interface Member {
  id: string;
  username: string;
  displayName: string;
  farmName: string;
  /** 미인증 | 인증 대기중(예전 값: 인증중) | 인증 */
  certification: string | null;
  businessNumber: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  addressDetail: string | null;
  mainCrop: string | null;
  description: string | null;
  createdAt: string | null;
  certifiedAt?: string | null;
}
