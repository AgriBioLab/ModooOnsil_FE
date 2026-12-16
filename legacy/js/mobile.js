// 모바일 전용 화면 보조 스크립트.
// 서비스는 휴대폰 화면만 지원한다. PC에서 열어도 휴대폰 폭(최대 480px) 화면을 가운데에 보여 준다(/css/mobile.css).
//  1) 하단 탭바: 홈 · 온실 · 작기 · 일지 · 더보기(기존 사이드바 드로어를 연다)
//  2) 목록 테이블 → 카드: 각 칸에 머리글 글자를 data-label로 넣어 CSS가 "머리글 : 값" 카드로 그린다
//  3) 목록 필터 접기: 필터 폼을 "검색 조건" 버튼 아래로 접어 목록이 먼저 보이게 한다
//  4) 회원가입: 선택 항목("추가 정보 입력")에 값이나 오류가 있으면 펼친다
(() => {
  'use strict';

  const TABS = [
    { key: 'home', label: '홈', href: '/', match: ['/', '/index.html'],
      icon: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>' },
    { key: 'greenhouse', label: '온실', href: '/greenhouses', match: ['/greenhouses'],
      icon: '<path d="M3 21h18M5 21V10l7-6 7 6v11M9 21v-6h6v6"/>' },
    { key: 'plan', label: '작기', href: '/cultivation-plans', match: ['/cultivation-plans'],
      icon: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>' },
    { key: 'diary', label: '일지', href: '/cultivation-diaries', match: ['/cultivation-diaries'],
      icon: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>' }
  ];

  // 온실 환경변화·환경이슈는 주소가 /greenhouses/... 이지만 탭바에서는 "더보기"에 둔다.
  const MORE_PATHS = ['/greenhouses/environments', '/greenhouses/environment-issues', '/environments',
    '/environment-issues', '/mypage'];

  const startsWithPath = (pathname, base) =>
    base === '/' ? pathname === '/' : pathname === base || pathname.startsWith(base + '/');

  function currentTabKey(pathname) {
    if (MORE_PATHS.some(base => startsWithPath(pathname, base))) return 'more';
    const tab = TABS.find(item => item.match.some(base => startsWithPath(pathname, base)));
    return tab ? tab.key : '';
  }

  const svg = paths =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

  // === 1. 하단 탭바 ===
  function initTabBar() {
    const menuButton = document.getElementById('menuToggleBtn');
    if (!document.getElementById('appSidebar') || document.querySelector('.app-tabbar')) return;

    const active = currentTabKey(location.pathname);
    const nav = document.createElement('nav');
    nav.className = 'app-tabbar';
    nav.setAttribute('aria-label', '하단 메뉴');
    nav.innerHTML = TABS.map(tab => `
      <a class="app-tabbar-item" href="${tab.href}"${tab.key === active ? ' aria-current="page"' : ''}>
        ${svg(tab.icon)}<span>${tab.label}</span>
      </a>`).join('') + `
      <button type="button" class="app-tabbar-item" id="appTabbarMore"${active === 'more' ? ' aria-current="page"' : ''}
        aria-controls="appSidebar" aria-haspopup="dialog">
        ${svg('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>')}<span>더보기</span>
      </button>`;
    document.body.appendChild(nav);
    document.body.classList.add('has-app-tabbar');

    // 더보기 = 기존 사이드바(전체메뉴) 드로어. 열고 닫기·포커스 처리는 common.js가 맡는다.
    nav.querySelector('#appTabbarMore').addEventListener('click', () => menuButton?.click());
  }

  // === 2. 목록 테이블 → 카드 ===
  function labelTable(table) {
    const headers = Array.from(table.querySelectorAll('thead th')).map(th => th.textContent.trim());
    if (!headers.length) return;
    table.classList.add('is-card-table');
    // "번호" 칸은 카드에서 숨기고, 그다음 첫 칸(이름·작업일 등)을 카드 제목으로 쓴다.
    const hidden = headers.map(text => text === '번호' || text === 'No' || text === '');
    const titleIndex = hidden.findIndex(isHidden => !isHidden);
    for (const row of table.querySelectorAll('tbody tr')) {
      Array.from(row.children).forEach((cell, index) => {
        if (cell.colSpan > 1) {
          cell.classList.add('is-full');
          return;
        }
        cell.classList.toggle('is-hidden', hidden[index]);
        cell.classList.toggle('is-title', index === titleIndex);
        if (headers[index] && cell.dataset.label !== headers[index]) cell.dataset.label = headers[index];
      });
    }
  }

  function initCardTables() {
    const tables = document.querySelectorAll('table.data-table');
    if (!tables.length) return;
    tables.forEach(labelTable);
    // 목록은 각 페이지 스크립트가 tbody.innerHTML로 다시 그리므로, 바뀔 때마다 다시 붙인다.
    const observer = new MutationObserver(records => {
      const changed = new Set(records.map(record => record.target.closest?.('table.data-table')).filter(Boolean));
      changed.forEach(labelTable);
    });
    tables.forEach(table => observer.observe(table, { childList: true, subtree: true }));
  }

  // === 3. 목록 필터 접기 ===
  function initFilterToggles() {
    const forms = document.querySelectorAll('form.list-filter-strip[id$="Filters"]');
    forms.forEach((form, index) => {
      if (form.dataset.mobileToggle) return;
      form.dataset.mobileToggle = 'true';
      if (!form.id) form.id = `listFilters${index}`;

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'filter-toggle';
      button.setAttribute('aria-controls', form.id);
      button.setAttribute('aria-expanded', 'false');
      button.innerHTML = `${svg('<path d="M4 5h16l-6 8v5l-4 2v-7z"/>')}<span>검색 조건</span><span class="filter-toggle-count" hidden></span>`;
      form.before(button);
      form.classList.add('is-collapsed');

      const count = button.querySelector('.filter-toggle-count');
      const syncCount = () => {
        const used = Array.from(form.querySelectorAll('select, input'))
          .filter(field => field.type !== 'hidden' && field.value).length;
        count.hidden = !used;
        count.textContent = used ? `${used}개 적용` : '';
      };

      button.addEventListener('click', () => {
        const open = form.classList.toggle('is-collapsed') === false;
        button.setAttribute('aria-expanded', String(open));
      });
      form.addEventListener('change', syncCount);
      form.addEventListener('reset', () => setTimeout(syncCount));
      form.addEventListener('submit', () => {
        form.classList.add('is-collapsed');
        button.setAttribute('aria-expanded', 'false');
        syncCount();
      });
      syncCount();
    });
  }

  // === 4. 회원가입 "추가 정보" 접기 ===
  // 선택 항목에 오류가 나면(예: 이메일 형식) 접힌 칸을 펼쳐 오류가 보이게 한다.
  function initSignupOptional() {
    const watch = () => {
      const details = document.getElementById('signupOptional');
      if (!details || details.dataset.watched) return;
      details.dataset.watched = 'true';
      const openIfNeeded = () => {
        const hasValue = Array.from(details.querySelectorAll('input, textarea')).some(field => field.value);
        const hasError = Array.from(details.querySelectorAll('.auth-feedback')).some(p => p.textContent.trim());
        if (hasValue || hasError) details.open = true;
      };
      new MutationObserver(openIfNeeded).observe(details, { childList: true, subtree: true, characterData: true });
      openIfNeeded();
    };
    // 회원가입 단계는 auth.js가 템플릿으로 다시 그리므로 본문이 바뀔 때마다 다시 붙인다.
    const mount = document.getElementById('signupStepMount');
    if (!mount) return;
    watch();
    new MutationObserver(watch).observe(mount, { childList: true, subtree: true });
  }

  initTabBar();
  initCardTables();
  initFilterToggles();
  initSignupOptional();
})();
