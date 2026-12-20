import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { setUnauthorizedHandler } from '../api/client';
import { AuthContext, type AuthValue } from './auth';
import { fetchCurrentMember, logout as requestLogout } from './authApi';
import type { Member } from './types';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [member, setMember] = useState<Member | null | undefined>(undefined);
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    try {
      const current = await fetchCurrentMember();
      setMember(current);
      return current;
    } catch {
      setMember(null);
      return null;
    }
  }, []);

  useEffect(() => {
    // 첫 화면을 그리기 전에 한 번만 로그인 여부를 확인한다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  useEffect(() => {
    // API가 401을 돌려주면(토큰 만료 등) 로그인 화면으로 보낸다.
    setUnauthorizedHandler(() => {
      setMember(null);
      navigate('/login', { replace: true });
    });
  }, [navigate]);

  const value = useMemo<AuthValue>(
    () => ({
      member,
      refresh,
      updateMember: changes => setMember(current => (current ? { ...current, ...changes } : current)),
      logout: async () => {
        await requestLogout();
        setMember(null);
        navigate('/login', { replace: true });
      },
    }),
    [member, refresh, navigate],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
