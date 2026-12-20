import { Outlet } from 'react-router';
import { AuthProvider } from '../auth/AuthProvider';
import { ConfirmProvider } from '../components/ConfirmProvider';
import { ToastProvider } from '../components/ToastProvider';
import { ScreenStyles } from './ScreenStyles';

/** 모든 화면의 바깥 틀: 로그인 상태 · 알림 · 확인 시트를 제공한다. */
export function RootLayout() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AuthProvider>
          <ScreenStyles />
          <Outlet />
        </AuthProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}
