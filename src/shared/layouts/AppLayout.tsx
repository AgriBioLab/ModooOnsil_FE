import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useBodyClass } from '../utils/useBodyClass';
import { Sidebar } from './Sidebar';
import { TabBar } from './TabBar';
import { Topbar } from './Topbar';

/** 로그인 후 화면의 공통 틀: 상단 헤더 + 본문 + 푸터 + 하단 탭바 + 전체메뉴 */
export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useBodyClass('has-app-tabbar');
  useBodyClass('drawer-open', menuOpen);

  // 화면을 옮기면 맨 위부터 보여 준다.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const closeMenu = useCallback((restoreFocus: boolean) => {
    setMenuOpen(false);
    if (restoreFocus) document.getElementById('appTabbarMore')?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        본문 바로가기
      </a>
      <div className="app">
        <div className="workarea">
          <Topbar menuOpen={menuOpen} onToggleMenu={() => setMenuOpen(!menuOpen)} />
          <Outlet />
          <footer className="site-footer">
            <strong>모두의온실</strong>
            <span>농민 누구나 쉽고 간편하게 쓰는 온실 재배관리</span>
          </footer>
        </div>
      </div>
      <Sidebar open={menuOpen} onClose={closeMenu} />
      <TabBar menuOpen={menuOpen} onOpenMenu={() => setMenuOpen(true)} />
    </>
  );
}
