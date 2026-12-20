import type { IconName } from '../components/Icon';

// 전체메뉴(드로어)와 하단 탭바의 메뉴 구성. 메뉴를 추가·변경할 때는 이 파일만 고친다.

export interface MenuLink {
  label: string;
  to: string;
}

export interface MenuGroup {
  label: string;
  icon: IconName;
  links: MenuLink[];
}

export const MENU_GROUPS: MenuGroup[] = [
  {
    label: '재배일지작업',
    icon: 'diary',
    links: [
      { label: '재배일지작업목록', to: '/cultivation-diaries' },
      { label: '재배일지작업등록', to: '/cultivation-diaries/new' },
    ],
  },
  {
    label: '작기계획',
    icon: 'plan',
    links: [
      { label: '작기계획목록', to: '/cultivation-plans' },
      { label: '작기계획등록', to: '/cultivation-plans/new' },
    ],
  },
  {
    label: '온실',
    icon: 'greenhouse',
    links: [
      { label: '온실 환경변화', to: '/greenhouses/environments' },
      { label: '온실 환경 이슈', to: '/greenhouses/environment-issues' },
      { label: '온실목록', to: '/greenhouses' },
      { label: '온실등록', to: '/greenhouses/new' },
    ],
  },
  {
    label: '내정보',
    icon: 'member',
    links: [
      { label: '농장정보', to: '/mypage' },
      { label: '농업경영체 인증', to: '/mypage?tab=cert' },
      { label: '농민 회원정보', to: '/mypage?tab=pw' },
    ],
  },
];

export interface Tab {
  label: string;
  to: string;
  icon: IconName;
}

/** 하단 탭바. 마지막 "메뉴" 버튼은 전체메뉴를 연다. */
export const TABS: Tab[] = [
  { label: '홈', to: '/', icon: 'home' },
  { label: '일지', to: '/cultivation-diaries', icon: 'diary' },
  { label: '작기', to: '/cultivation-plans', icon: 'plan' },
  { label: '온실', to: '/greenhouses', icon: 'greenhouse' },
];

/** 탭바에 없는 화면. 이 화면에서는 "메뉴" 탭이 선택된 것으로 보인다. */
const MENU_ONLY_PATHS = ['/greenhouses/environments', '/greenhouses/environment-issues', '/mypage'];

const isUnder = (pathname: string, base: string) =>
  base === '/' ? pathname === '/' : pathname === base || pathname.startsWith(base + '/');

/** 현재 주소에 맞는 탭. 'more'는 "메뉴" 탭 */
export function currentTab(pathname: string): string {
  if (MENU_ONLY_PATHS.some(base => isUnder(pathname, base))) return 'more';
  return TABS.find(tab => isUnder(pathname, tab.to))?.to ?? '';
}

/**
 * 전체메뉴에서 현재 화면에 해당하는 링크.
 * 주소가 가장 길게 겹치는 링크를 고른다. (/greenhouses/3 → 온실목록, /greenhouses/new → 온실등록)
 */
export function currentMenuLink(pathname: string, search: string): string | undefined {
  const tab = new URLSearchParams(search).get('tab');
  if (pathname === '/mypage') {
    return tab === 'cert' ? '/mypage?tab=cert' : tab === 'pw' ? '/mypage?tab=pw' : '/mypage';
  }
  const candidates = MENU_GROUPS.flatMap(group => group.links.map(link => link.to)).filter(to =>
    to.endsWith('/new') ? pathname === to : isUnder(pathname, to) && !pathname.endsWith('/new'),
  );
  return candidates.sort((a, b) => b.length - a.length)[0];
}
