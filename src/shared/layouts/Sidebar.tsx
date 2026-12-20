import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../auth/auth';
import { certificationBadge } from '../auth/certification';
import { BrandLockup } from '../components/BrandLockup';
import { Icon } from '../components/Icon';
import { MENU_GROUPS, currentMenuLink } from './menu';

interface SidebarProps {
  open: boolean;
  onClose: (restoreFocus: boolean) => void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** 전체메뉴 드로어. 하단 탭바의 "메뉴"나 상단 메뉴 버튼으로 연다. */
export function Sidebar({ open, onClose }: SidebarProps) {
  const { member } = useAuth();
  const { pathname, search } = useLocation();
  const panel = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const active = currentMenuLink(pathname, search);
  const badge = certificationBadge(member?.certification);

  // 열리면 닫기 버튼에 포커스를 두고, Tab 키가 메뉴 안에서만 돌게 한다.
  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose(true);
        return;
      }
      if (event.key !== 'Tab' || !panel.current) return;
      const focusable = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => el.offsetParent !== null);
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <div className="sidebar-frame">
      <div className={`sidebar-backdrop${open ? ' is-open' : ''}`} aria-hidden="true" onClick={() => onClose(true)} />
      <aside
        ref={panel}
        id="appSidebar"
        className={`sidebar${open ? ' is-open' : ''}`}
        inert={!open}
        aria-hidden={open ? undefined : true}
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-label={open ? '전체메뉴' : '서비스 탐색'}
      >
        <div className="sidebar-head">
          <Link className="brand" to="/" aria-label="모두의 온실 홈" onClick={() => onClose(false)}>
            <BrandLockup inverse />
          </Link>
          <button ref={closeButton} type="button" className="sidebar-close-btn" aria-label="전체메뉴 닫기" onClick={() => onClose(true)}>
            <Icon name="close" strokeWidth={2.2} />
          </button>
        </div>
        <div className="sidebar-user-bar" aria-label="로그인 계정 요약">
          <div className="sidebar-user-meta">
            <strong>{member?.displayName}</strong>
            <span className="sidebar-cert-badge" data-cert={badge.state}>
              {badge.label}
            </span>
          </div>
          <div className="sidebar-user-farm">{member?.farmName}</div>
        </div>
        <nav className="nav" aria-label="주 메뉴">
          <Link className="navbtn nav-home" to="/" aria-current={pathname === '/' ? 'location' : undefined} onClick={() => onClose(false)}>
            <Icon name="home" className="nav-ico" />
            <span>홈</span>
          </Link>
          {MENU_GROUPS.map(group => (
            <div key={group.label} className="navgroup" role="group" aria-label={group.label}>
              <div className="navhead nav-group-title">
                <Icon name={group.icon} className="nav-ico" />
                {group.label}
              </div>
              {group.links.map(link => (
                <Link
                  key={link.to}
                  className="navbtn nav-sub"
                  to={link.to}
                  aria-current={link.to === active ? 'location' : undefined}
                  onClick={() => onClose(false)}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">{member?.farmName}</div>
      </aside>
    </div>
  );
}
