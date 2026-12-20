import { Link } from 'react-router';
import { useAuth } from '../auth/auth';
import { certificationBadge } from '../auth/certification';
import { BrandLockup } from '../components/BrandLockup';
import { Icon } from '../components/Icon';
import { useToast } from '../components/toast';

/** 상단 헤더: 메뉴 버튼 · 로고 · 로그인 계정 */
export function Topbar({ menuOpen, onToggleMenu }: { menuOpen: boolean; onToggleMenu: () => void }) {
  const { member, logout } = useAuth();
  const notify = useToast();
  const badge = certificationBadge(member?.certification);
  const greeting = member?.displayName?.trim() ? `${member.displayName.trim()}님` : '';

  async function handleLogout() {
    try {
      await logout();
    } catch {
      notify('로그아웃하지 못했습니다. 다시 시도하세요.');
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-start">
        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="전체메뉴 열기"
          aria-controls="appSidebar"
          aria-expanded={menuOpen}
          onClick={onToggleMenu}
        >
          <Icon name="menu" />
          <span>메뉴</span>
        </button>
        <Link className="topbar-brand" to="/" aria-label="모두의 온실 홈">
          <BrandLockup />
        </Link>
        <div className="topbar-title" />
      </div>
      <div className="header-account" aria-label="로그인 사용자 정보">
        <span className="header-identity">
          <Link id="userName" to="/mypage" title={greeting}>
            {greeting}
          </Link>
          <span id="userCertification" data-cert={badge.state}>
            {badge.label}
          </span>
        </span>
        <Link id="myInfoButton" className="btn xs header-btn" to="/mypage">
          내정보
        </Link>
        <button id="logoutButton" className="btn xs header-btn" type="button" onClick={handleLogout}>
          로그아웃
        </button>
      </div>
    </header>
  );
}
