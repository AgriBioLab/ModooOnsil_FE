// 공통 레이아웃(정적 HTML 페이지)과 서버 세션.
(() => {
  'use strict';

  // === 0. URL 경로 → 화면 상태 ===
  // 정적 HTML은 서버 값을 받지 못하므로, 주소(/greenhouses/3/edit 등)에서 화면 종류와 id를 읽어
  // body의 data-*에 넣는다. 각 페이지 스크립트는 이 값(dataset.greenhouseView, dataset.greenhouseId 등)을 읽는다.
  //  - <body data-route="/greenhouses" data-route-key="greenhouse">
  //  - /base → list, /base/new → create, /base/{id} → detail, /base/{id}/edit → edit
  //  - data-view="create edit"  : 해당 화면이 아니면 요소를 제거
  //  - data-edit-text="..."     : 수정 화면이면 글자를 바꿈
  //  - data-edit-href="/x/{id}" : 수정 화면이면 링크를 바꿈
  //  - data-href="/x/{id}/edit" : 항상 {id}를 채운 링크로 바꿈
  //  - data-edit-disabled       : 수정 화면이면 비활성화
  //  - <body data-page-edit="..."> : 화면 종류별 data-page 값
  function applyRoute() {
    const body = document.body;
    const base = body.dataset.route;
    const key = body.dataset.routeKey;
    if (!base || !key) return;

    const rest = location.pathname.startsWith(base) ? location.pathname.slice(base.length) : '';
    const segments = rest.split('/').filter(Boolean);
    let view = 'list';
    let id = '';
    if (segments[0] === 'new') view = 'create';
    else if (segments.length === 1) [view, id] = ['detail', segments[0]];
    else if (segments.length >= 2 && segments[1] === 'edit') [view, id] = ['edit', segments[0]];

    body.dataset[key + 'View'] = view;
    body.dataset[key + 'Id'] = id;
    const pageKey = 'page' + view.charAt(0).toUpperCase() + view.slice(1);
    if (body.dataset[pageKey]) body.dataset.page = body.dataset[pageKey];

    const withId = template => template.replaceAll('{id}', encodeURIComponent(id));
    for (const element of document.querySelectorAll('[data-view]')) {
      if (!element.dataset.view.split(/\s+/).includes(view)) element.remove();
    }
    for (const element of document.querySelectorAll('[data-href]')) {
      element.setAttribute('href', withId(element.dataset.href));
    }
    if (view !== 'edit') return;
    for (const element of document.querySelectorAll('[data-edit-text]')) {
      element.textContent = element.dataset.editText;
    }
    for (const element of document.querySelectorAll('[data-edit-href]')) {
      element.setAttribute('href', withId(element.dataset.editHref));
    }
    for (const element of document.querySelectorAll('[data-edit-disabled]')) {
      element.disabled = true;
    }
  }

  applyRoute();

  const HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  let toastTimer;

  // === 1. 접근성 · 모바일 드로어 ===
  function ensureSkipLink() {
    if (!document.getElementById('main') || document.querySelector('.skip-link')) return;
    const skipLink = document.createElement('a');
    skipLink.className = 'skip-link';
    skipLink.href = '#main';
    skipLink.textContent = '본문 바로가기';
    document.body.prepend(skipLink);
  }

  function initMobileDrawer() {
    const sidebar = document.getElementById('appSidebar');
    const toggleBtn = document.getElementById('menuToggleBtn');
    if (!sidebar || !toggleBtn) return;

    const closeBtn = document.getElementById('sidebarCloseBtn');
    let backdrop = document.getElementById('sidebarBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'sidebar-backdrop';
      backdrop.id = 'sidebarBackdrop';
      backdrop.setAttribute('aria-hidden', 'true');
    }

    const drawerFrame = document.createElement('div');
    drawerFrame.className = 'sidebar-frame';
    drawerFrame.append(backdrop, sidebar);
    document.body.appendChild(drawerFrame);

    // 모바일 전용 서비스: 화면 폭과 관계없이 사이드바는 항상 드로어(하단 탭바의 "더보기")로 동작한다.
    const mobileQuery = window.matchMedia('all');
    let isOpen = false;

    const getFocusableElements = () =>
      Array.from(
        sidebar.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter(element => element.offsetParent !== null);

    const syncDrawerAccessibility = () => {
      if (mobileQuery.matches) {
        if (isOpen) {
          sidebar.removeAttribute('aria-hidden');
          sidebar.inert = false;
          sidebar.setAttribute('role', 'dialog');
          sidebar.setAttribute('aria-modal', 'true');
          sidebar.setAttribute('aria-label', '전체메뉴');
          return;
        }
        sidebar.setAttribute('aria-hidden', 'true');
        sidebar.inert = true;
        sidebar.removeAttribute('role');
        sidebar.removeAttribute('aria-modal');
        sidebar.setAttribute('aria-label', '서비스 탐색');
        return;
      }

      if (isOpen) {
        isOpen = false;
        sidebar.classList.remove('is-open');
        backdrop.classList.remove('is-open');
        document.body.classList.remove('drawer-open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
      sidebar.removeAttribute('aria-hidden');
      sidebar.inert = false;
      sidebar.removeAttribute('role');
      sidebar.removeAttribute('aria-modal');
      sidebar.setAttribute('aria-label', '서비스 탐색');
    };

    const openDrawer = () => {
      if (!mobileQuery.matches || isOpen) return;
      isOpen = true;
      sidebar.classList.add('is-open');
      backdrop.classList.add('is-open');
      document.body.classList.add('drawer-open');
      toggleBtn.setAttribute('aria-expanded', 'true');
      syncDrawerAccessibility();
      void sidebar.offsetWidth;
      const focusTarget = closeBtn || getFocusableElements()[0];
      if (!focusTarget) return;
      focusTarget.focus({ preventScroll: true });
      requestAnimationFrame(() => {
        if (isOpen && document.activeElement !== focusTarget) {
          focusTarget.focus({ preventScroll: true });
        }
      });
    };

    const closeDrawer = (restoreFocus = true) => {
      if (!isOpen) return;
      isOpen = false;
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      document.body.classList.remove('drawer-open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      syncDrawerAccessibility();
      if (restoreFocus && mobileQuery.matches) {
        (document.getElementById('appTabbarMore') || toggleBtn).focus({ preventScroll: true });
      }
    };

    toggleBtn.addEventListener('click', () => (isOpen ? closeDrawer(true) : openDrawer()));
    if (closeBtn) closeBtn.addEventListener('click', () => closeDrawer(true));
    backdrop.addEventListener('click', () => closeDrawer(true));

    sidebar.addEventListener('click', event => {
      if (isOpen && event.target.closest('a.navbtn, a.brand')) {
        closeDrawer(false);
      }
    });

    document.addEventListener('keydown', event => {
      if (!isOpen) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDrawer(true);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = getFocusableElements();
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    if (typeof mobileQuery.addEventListener === 'function') {
      mobileQuery.addEventListener('change', syncDrawerAccessibility);
    } else if (typeof mobileQuery.addListener === 'function') {
      mobileQuery.addListener(syncDrawerAccessibility);
    }

    syncDrawerAccessibility();
  }

  ensureSkipLink();

  const ready = Promise.resolve().then(() => {
    initMobileDrawer();
  });

  // === 2. 알림 토스트 · 인증 배지 · 계정 바인딩 ===
  const resultToastKey = 'modooonsil.action-result';
  function navigateWithResult(url, message) {
    try {
      const destination = new URL(url, location.href);
      sessionStorage.setItem(resultToastKey, JSON.stringify({ path: destination.pathname, message }));
    } catch {
      notify(message);
    }
    location.assign(url);
  }

  function restoreResultToast() {
    try {
      const result = JSON.parse(sessionStorage.getItem(resultToastKey) || 'null');
      if (result?.path !== location.pathname) return;
      sessionStorage.removeItem(resultToastKey);
      notify(result.message);
    } catch {
      // Navigation can still succeed when session storage is unavailable.
    }
  }

  let actionConfirmation;
  function confirmAction(heading, message, action, hint = '', danger = true) {
    if (!actionConfirmation) {
      actionConfirmation = document.createElement('dialog');
      actionConfirmation.className = 'action-confirm-sheet';
      actionConfirmation.setAttribute('aria-labelledby', 'action-confirm-title');
      actionConfirmation.setAttribute('aria-describedby', 'action-confirm-message action-confirm-hint');
      actionConfirmation.innerHTML = `
        <div class="action-confirm-header">
          <h2 id="action-confirm-title"></h2>
          <form method="dialog" data-confirm-close><button class="btn" value="cancel">닫기</button></form>
        </div>
        <p id="action-confirm-message"></p>
        <p id="action-confirm-hint" class="muted" hidden></p>
        <form method="dialog" class="action-confirm-buttons">
          <button class="btn" value="cancel" autofocus>취소</button>
          <button class="btn" value="confirm"></button>
        </form>`;
      document.body.append(actionConfirmation);
    }
    const sheet = actionConfirmation;
    if (sheet.open) return Promise.resolve(false);
    sheet.querySelector('#action-confirm-title').textContent = heading;
    sheet.querySelector('#action-confirm-message').textContent = message;
    const hintElement = sheet.querySelector('#action-confirm-hint');
    hintElement.textContent = hint;
    hintElement.hidden = !hint;
    const confirm = sheet.querySelector('[value="confirm"]');
    confirm.textContent = action;
    sheet.querySelector('[data-confirm-close]').hidden = action === '삭제';
    confirm.classList.toggle('danger', danger);
    confirm.classList.toggle('main', !danger);
    sheet.returnValue = 'cancel';
    return new Promise(resolve => {
      sheet.addEventListener('close', () => resolve(sheet.returnValue === 'confirm'), { once: true });
      sheet.showModal();
    });
  }

  function notify(message) {
    const notice = document.getElementById('toast');
    if (!notice) return;
    const openDialog = [...document.querySelectorAll('dialog[open]')].at(-1);
    (openDialog || document.body).append(notice);
    notice.textContent = message;
    notice.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      notice.classList.add('hidden');
    }, 3400);
  }

  // === 로그인 토큰(JWT) ===
  const TOKEN_KEY = 'modooonsil.token';

  function saveToken(authorization) {
    localStorage.setItem(TOKEN_KEY, authorization);
  }

  // BE API 요청. 저장된 토큰을 Authorization 헤더에 붙이고, 401이면 만료된 토큰이므로 지운다.
  async function apiFetch(url, options = {}) {
    const headers = new Headers(options.headers);
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) headers.set('Authorization', token);
    const response = await fetch(url, { ...options, headers });
    if (response.status === 401) localStorage.removeItem(TOKEN_KEY);
    return response;
  }

  async function currentMember() {
    const response = await apiFetch('/api/auth/me', { headers: { Accept: 'application/json' } });
    if (response.status === 401) return null;
    return (await checkResponse(response)).json();
  }

  // 로그인이 필요한 화면. 화면 HTML은 FE 서버가 그대로 내려주므로, 로그인하지 않았으면 여기서 /login으로 보낸다.
  // (데이터는 BE /api가 401로 막는다. 예전 BE SecurityConfig의 화면 경로 목록과 같다.)
  const PROTECTED_PATHS = ['/mypage', '/greenhouses', '/environments', '/environment-issues',
    '/cultivation-plans', '/cultivation-diaries'];

  function isProtectedPath(pathname) {
    return PROTECTED_PATHS.some(base => pathname === base || pathname.startsWith(base + '/'));
  }

  async function requireLogin() {
    if (!isProtectedPath(location.pathname)) return;
    try {
      if (!await currentMember()) location.replace('/login');
    } catch {
      // 세션 확인에 실패하면 화면을 그대로 두고 각 페이지의 오류 처리에 맡긴다.
    }
  }

  async function logout() {
    try {
      const response = await apiFetch('/api/auth/logout', { method: 'POST' });
      await checkResponse(response);
      localStorage.removeItem(TOKEN_KEY);
      location.replace('/login');
    } catch {
      notify('로그아웃하지 못했습니다. 다시 시도하세요.');
    }
  }

  function normalizeCertification(certification) {
    return certification === '인증중' ? '인증 대기중' : certification;
  }

  function resolveCertificationDisplay(value) {
    const certification = normalizeCertification(value);
    const label = certification === '인증' ? '농업경영체 인증회원' : certification || '';
    if (!label) return { label: '', state: '' };
    if (certification === '인증') return { label, state: 'certified' };
    if (certification === '인증 대기중') return { label, state: 'pending' };
    return { label, state: 'none' };
  }

  function applyCertificationBadge(element, label, state) {
    if (!element) return;
    element.textContent = label;
    if (state) element.dataset.cert = state;
    else delete element.dataset.cert;
  }
  function showAccount(member) {
    const { label, state } = resolveCertificationDisplay(member.certification);
    const userNameEl = document.getElementById('userName');
    if (userNameEl) {
      const name = member.displayName?.trim();
      const greeting = name ? `${name}님` : '';
      userNameEl.textContent = greeting;
      userNameEl.title = greeting;
    }
    applyCertificationBadge(document.getElementById('userCertification'), label, state);

    const sidebarUserName = document.getElementById('sidebarUserName');
    if (sidebarUserName) sidebarUserName.textContent = member.displayName || '';
    applyCertificationBadge(document.getElementById('sidebarUserCert'), label, state);

    const sidebarUserFarm = document.getElementById('sidebarUserFarm');
    if (sidebarUserFarm) sidebarUserFarm.textContent = member.farmName || '';

    const sidebarFoot = document.getElementById('sidebarFoot');
    if (sidebarFoot) sidebarFoot.textContent = member.farmName;
  }

  function bindAccount(onProfile) {
    const profileButton = document.getElementById('myInfoButton');
    if (profileButton) {
      profileButton.addEventListener('click', event => {
        event.preventDefault();
        onProfile();
      });
    }
    const logoutButton = document.getElementById('logoutButton');
    if (logoutButton) {
      logoutButton.addEventListener('click', logout);
    }
  }

  // === 3. 내비게이션 · XSS/네트워크 공용 유틸 ===
  function setCurrentMenu(entry) {
    let activeLink;
    for (const link of document.querySelectorAll('#navigation [data-go]')) {
      if (link.dataset.go === entry) {
        activeLink = link;
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
    return activeLink;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => HTML_ESCAPE_MAP[ch]);
  }

  // HTTP 응답 상태 확인 및 JSON 오류 메시지 추출 (CJPA 공통 응답 처리 기준)
  function checkResponse(response) {
    if (response.ok) return response;
    return response.json()
      .catch(() => null)
      .then(errorBody => {
        const message = errorBody && typeof errorBody.message === 'string'
          ? errorBody.message
          : 'HTTP ' + response.status;
        throw new Error(message);
      });
  }

  function fetchJson(url, options) {
    return apiFetch(url, options)
      .then(checkResponse)
      .then(response => response.json());
  }

  function setButtonsDisabled(buttons, disabled) {
    for (const button of buttons) {
      if (button) button.disabled = disabled;
    }
  }

  function renderPagination(container, page, totalPages, onSelect) {
    const restoreFocus = container.contains(document.activeElement);
    container.replaceChildren();
    container.hidden = totalPages < 1;
    if (container.hidden) return;

    function addButton(label, target, disabled = false) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'page-button';
      button.textContent = label;
      button.disabled = disabled;
      button.addEventListener('click', () => onSelect(target));
      container.append(button);
      return button;
    }

    addButton('이전', page - 1, page === 1);
    const pages = new Set([1]);
    const firstPage = totalPages <= 7 ? 1 : Math.max(2, page - 2);
    const lastPage = totalPages <= 7 ? totalPages : Math.min(totalPages - 1, page + 2);
    for (let number = firstPage; number <= lastPage; number++) {
      pages.add(number);
    }
    pages.add(totalPages);

    let previous = 0;
    for (const number of pages) {
      if (number > previous + 1) {
        const ellipsis = document.createElement('span');
        ellipsis.className = 'page-ellipsis';
        ellipsis.textContent = '…';
        ellipsis.setAttribute('aria-hidden', 'true');
        container.append(ellipsis);
      }
      const button = addButton(String(number), number);
      if (number === page) {
        button.setAttribute('aria-current', 'page');
        if (restoreFocus) button.focus();
      }
      previous = number;
    }
    addButton('다음', page + 1, page === totalPages);
  }

  document.addEventListener('DOMContentLoaded', restoreResultToast);
  requireLogin();

  window.ModooCommon = {
    ready, notify, confirmAction, navigateWithResult, escapeHtml, checkResponse, fetchJson, setButtonsDisabled,
    apiFetch, saveToken, currentMember,
    showAccount, normalizeCertification, bindAccount, setCurrentMenu, renderPagination
  };
})();
