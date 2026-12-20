import { Link, useLocation } from 'react-router';
import { Icon } from '../components/Icon';
import { TABS, currentTab } from './menu';

/** 화면 아래 고정 탭바: 홈 · 일지 · 작기 · 온실 · 메뉴 */
export function TabBar({ onOpenMenu, menuOpen }: { onOpenMenu: () => void; menuOpen: boolean }) {
  const { pathname } = useLocation();
  const active = currentTab(pathname);

  return (
    <nav className="app-tabbar" aria-label="하단 메뉴">
      {TABS.map(tab => (
        <Link key={tab.to} className="app-tabbar-item" to={tab.to} aria-current={tab.to === active ? 'page' : undefined}>
          <Icon name={tab.icon} />
          <span>{tab.label}</span>
        </Link>
      ))}
      <button
        type="button"
        className="app-tabbar-item"
        id="appTabbarMore"
        aria-current={active === 'more' ? 'page' : undefined}
        aria-controls="appSidebar"
        aria-haspopup="dialog"
        aria-expanded={menuOpen}
        onClick={onOpenMenu}
      >
        <Icon name="menu" />
        <span>메뉴</span>
      </button>
    </nav>
  );
}
