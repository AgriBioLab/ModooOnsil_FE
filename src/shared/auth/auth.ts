import { createContext, useContext } from 'react';
import type { Member } from './types';

export interface AuthValue {
  /** undefined: 확인 중, null: 로그인하지 않음 */
  member: Member | null | undefined;
  /** 서버에서 회원 정보를 다시 읽는다 (로그인 직후 등) */
  refresh: () => Promise<Member | null>;
  /** 내정보 수정처럼 회원 정보가 바뀌었을 때 화면에 반영한다 */
  updateMember: (changes: Partial<Member>) => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth는 AuthProvider 안에서만 쓸 수 있습니다.');
  return value;
}

/** 로그인한 화면(RequireAuth 아래)에서 회원 정보를 꺼낸다. */
export function useMember(): Member {
  const { member } = useAuth();
  if (!member) throw new Error('useMember는 로그인이 필요한 화면에서만 쓸 수 있습니다.');
  return member;
}
