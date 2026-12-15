// 온실 목록 조회 · 필터링 · 이벤트 바인딩 (표준 DOM + fetch + window.ModooCommon).
(() => {
  'use strict';

  const {
    apiFetch,
    ready,
    notify,
    escapeHtml,
    currentMember,
    showAccount,
    bindAccount,
    setCurrentMenu,
    renderPagination
  } = window.ModooCommon;

  let activeRequest;

  // === 1. 카드 · 필터 렌더링 ===

  function setSelectOptions(select, values) {
    if (!select) return;
    const unique = [...new Set(values.filter(Boolean))];
    select.innerHTML = [
      '<option value="">전체</option>',
      ...unique.map(value => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`)
    ].join('');
  }

  const DEFAULT_GREENHOUSE_IMAGE = '/img/gh-default.svg';

  function renderGreenhouseCard(house) {
    const id = house.greenhouseId;
    const detailHref = id != null ? `/greenhouses/${encodeURIComponent(id)}` : '#';
    const name = house.greenhouseName || house.name || '이름 없음';
    const type = house.greenhouseType || house.type || '';
    const cover = house.coverType || house.coveringType || '—';
    const medium = house.mediumType || '—';
    const count = house.buildingCount ?? house.houseCount;
    const area = house.registeredArea;
    const imageUrl = house.greenhouseImageUrl || house.imageUrl || '';
    const resolvedImage = imageUrl || DEFAULT_GREENHOUSE_IMAGE;

    const mediaHtml = `<img src="${escapeHtml(resolvedImage)}" alt="${escapeHtml(name)} 사진" onerror="this.onerror=null;this.src='${DEFAULT_GREENHOUSE_IMAGE}'">`;

    const typeBadge = type
      ? `<span class="krds-badge bg-light-success">${escapeHtml(type)}</span>`
      : '';

    return `
      <article class="gh-card">
        <a class="gh-card-media" href="${escapeHtml(detailHref)}" aria-label="${escapeHtml(name)} 상세 보기">${mediaHtml}</a>
        <div class="gh-card-body">
          <div class="gh-card-head">
            <a class="gh-card-title" href="${escapeHtml(detailHref)}">${escapeHtml(name)}</a>
            ${typeBadge}
          </div>
          <dl class="gh-card-specs">
            <div><dt>피복형태</dt><dd>${escapeHtml(cover)}</dd></div>
            <div><dt>동 수</dt><dd>${count != null ? `${escapeHtml(String(count))}동` : '—'}</dd></div>
            <div><dt>등록 면적</dt><dd>${area != null ? `${escapeHtml(String(area))} ㎡` : '—'}</dd></div>
            <div><dt>배지형태</dt><dd>${escapeHtml(medium)}</dd></div>
          </dl>
        </div>
      </article>
    `;
  }

  async function requestList(path, signal) {
    const response = await apiFetch('/api/greenhouses' + path, {
      headers: { Accept: 'application/json' },
      signal
    });
    if (response.status === 401) {
      location.replace('/login');
      return;
    }
    if (!response.ok) throw new Error('온실 목록을 불러오지 못했습니다.');
    return response.json();
  }

  async function loadFilterOptions(form) {
    const greenhouses = await requestList('');
    if (!greenhouses) return;

    for (const select of form.querySelectorAll('select')) {
      setSelectOptions(select, greenhouses.map(house => house[select.name]));
    }
  }

  async function loadPage(filters, page = 1) {
    const grid = document.getElementById('ghCardGrid');
    const total = document.getElementById('ghTotal');
    const pagination = document.getElementById('ghPagination');

    activeRequest?.abort();
    const request = new AbortController();
    activeRequest = request;
    const params = new URLSearchParams(filters);
    params.set('page', String(page));

    try {
      const result = await requestList('/page?' + params, request.signal);
      if (!result || request.signal.aborted) return;

      if (page > Math.max(1, result.totalPages)) {
        return loadPage(filters, Math.max(1, result.totalPages));
      }

      total.textContent = String(result.total);
      grid.innerHTML = result.items.length
        ? result.items.map(renderGreenhouseCard).join('')
        : '<p class="empty">조건에 맞는 온실이 없습니다.</p>';
      renderPagination(pagination, result.page, result.totalPages, next => loadPage(filters, next));
    } catch (failure) {
      if (request.signal.aborted) return;
      total.textContent = '0';
      grid.innerHTML = `<p class="empty" role="alert">${escapeHtml(failure.message)}</p>`;
      renderPagination(pagination, 1, 0);
    }
  }

  function bindEvents(form) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      loadPage(new FormData(form));
    });

    document.getElementById('ghResetBtn').addEventListener('click', () => {
      form.reset();
      loadPage(new FormData(form));
    });
  }

  // === 3. 페이지 진입점 ===

  document.addEventListener('DOMContentLoaded', async () => {
    const member = await currentMember();
    if (!member) {
      location.replace('/login');
      return;
    }

    await ready;
    showAccount(member);
    bindAccount(() => {
      location.href = '/mypage';
    });
    setCurrentMenu('gh-list');
    const form = document.getElementById('ghFilters');
    bindEvents(form);
    await Promise.all([
      loadPage(new FormData(form)),
      loadFilterOptions(form).catch(() => {
        notify('온실 검색 조건을 불러오지 못했습니다.');
      })
    ]);
  });
})();
