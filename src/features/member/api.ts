import { ApiError, request } from '../../shared/api/client';
import type { Member } from '../../shared/auth/types';

/** 아이디·이메일 사용 가능 여부 (true면 사용 가능) */
export function checkAvailability(field: 'username' | 'email', value: string) {
  return request<boolean>('/api/members/availability', { query: { [field]: value } });
}

export interface Registration {
  farmName: string;
  displayName: string;
  username: string;
  password: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  addressDetail: string | null;
  mainCrop: string | null;
  description: string | null;
  businessNumber: string | null;
}

/** 회원가입. 아이디·이메일이 이미 있으면 ApiError(409) */
export function register(registration: Registration) {
  return request<void>('/api/members', { method: 'POST', body: registration, fallbackMessage: '가입 정보를 저장하지 못했습니다.' });
}

export type FarmProfile = Pick<Member, 'farmName' | 'address' | 'addressDetail' | 'mainCrop' | 'description'>;
export type MemberProfile = Pick<Member, 'displayName' | 'email' | 'phone'>;

export function updateFarm(farm: FarmProfile) {
  return request<Member>('/api/auth/me/farm', { method: 'PUT', body: farm });
}

/** 회원정보 수정. 이메일이 이미 있으면 ApiError(409) */
export function updateProfile(profile: MemberProfile) {
  return request<Member>('/api/auth/me/profile', { method: 'PUT', body: profile });
}

/** 농업경영체 인증 요청. 이미 신청했거나 인증된 회원이면 ApiError(409) */
export function requestCertification(businessNumber: string) {
  return request<Member>('/api/auth/me/certification', { method: 'PUT', body: { businessNumber } });
}

/** 비밀번호 변경. 현재 비밀번호가 틀리면 ApiError(409) */
export function changePassword(currentPassword: string, newPassword: string) {
  return request<void>('/api/auth/password', { method: 'POST', body: { currentPassword, newPassword } });
}

export const isConflict = (error: unknown) => error instanceof ApiError && error.status === 409;
