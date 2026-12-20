import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './auth';

/**
 * 로그인한 회원만 볼 수 있는 화면들을 감싼다.
 * 로그인하지 않았으면 홈('/')은 서비스 소개(/landing)로, 그 밖의 화면은 로그인으로 보낸다.
 */
export function RequireAuth() {
  const { member } = useAuth();
  const { pathname } = useLocation();
  if (member === undefined) return null;
  if (!member) return <Navigate to={pathname === '/' ? '/landing' : '/login'} replace />;
  return <Outlet />;
}

/**
 * 로그인·회원가입처럼 로그인하지 않은 사람만 볼 화면. 이미 로그인했으면 홈으로 보낸다.
 * (로그인 직후에도 이 규칙으로 홈에 도착한다.)
 */
export function GuestOnly() {
  const { member } = useAuth();
  if (member === undefined) return null;
  if (member) return <Navigate to="/" replace />;
  return <Outlet />;
}
