// 온실 환경변화 · 환경이슈 화면 이벤트 바인딩 및 API 연동.
(() => {
  'use strict';

  const {
    apiFetch,
    ready,
    notify,
    escapeHtml,
    renderPagination,
    currentMember,
    showAccount,
    bindAccount,
    setCurrentMenu
  } = window.ModooCommon;
  const { dateRangeControl, mountDateRangePicker, today } = window.ModooDatePicker || {};

  // === 1. 환경변화 측정 항목 메타데이터 ===

  const MEASUREMENT_FIELDS = [
    { key: 'temperature', label: '온실 내부 온도 측정값', unit: '°C', group: 'is-air' },
    { key: 'humidity', label: '온실 내부 습도 측정값', unit: '%RH', group: 'is-air' },
    { key: 'co2', label: '온실 내부 이산화탄소 측정값', unit: 'ppm', group: 'is-air' },
    { key: 'radiation', label: '온실 내부 일사량 측정값', unit: 'W/m²', group: 'is-air' },
    { key: 'light', label: '온실 내부 광량 측정값', unit: 'μmol/m²/s', group: 'is-air' },
    { key: 'soilTemperature', label: '온실 내부 배지 온도 측정값', unit: '°C', group: 'is-sub' },
    { key: 'soilMoisture', label: '온실 내부 배지 수분 측정값', unit: '%', group: 'is-sub' },
    { key: 'soilEc', label: '온실 내부 배지 EC 측정값', unit: 'mS/cm', group: 'is-sub' },
    { key: 'soilPh', label: '온실 내부 배지 pH 측정값', unit: 'pH', group: 'is-sub' }
  ];

  const SENSOR_ICONS = {
    temperature: '<path d="M14 14.76V3.5a2 2 0 0 0-4 0v11.26a4 4 0 1 0 4 0Z"/>',
    humidity: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
    co2: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    radiation:
      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    light:
      '<path d="M12 3v3M5.6 5.6l2.1 2.1M3 12h3M18 12h3M16.3 7.7l2.1-2.1M8 14a4 4 0 1 1 8 0c0 1.6-1 2.6-1.5 3.5H9.5C9 16.6 8 15.6 8 14Z"/><path d="M10 21h4"/>',
    soilTemperature: '<path d="M14 14.76V3.5a2 2 0 0 0-4 0v11.26a4 4 0 1 0 4 0Z"/>',
    soilMoisture: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
    soilEc: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    soilPh: '<path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>'
  };

  const GREENHOUSE_BG_SVG =
    '<svg class="env-gh-bg" viewBox="0 0 1200 220" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M80 185V92c0-42 64-72 160-72h720c96 0 160 30 160 72v93" stroke="#1f7a4c" stroke-opacity="0.14" stroke-width="2"/><path d="M80 96h1040M240 20v165M420 20v165M600 20v165M780 20v165M960 20v165" stroke="#1f7a4c" stroke-opacity="0.09" stroke-width="1.5"/><path d="M140 62c60-18 120 18 180 0s120 18 180 0 120 18 180 0 120 18 180 0 120 18 180 0" stroke="#2563eb" stroke-opacity="0.11" stroke-width="1.5" stroke-dasharray="6 6"/><circle cx="1040" cy="48" r="18" stroke="#d97706" stroke-opacity="0.18" stroke-width="1.5"/><path d="M60 190h1080M90 204h1020" stroke="#b46914" stroke-opacity="0.16" stroke-width="2" stroke-dasharray="10 6"/></svg>';

  const PLAN_STATUS_LABELS = {
    IN_PROGRESS: '진행',
    PLANNING: '계획',
    COMPLETED: '완료',
    STOPPED: '중단'
  };

  const byId = id => document.getElementById(id);
  const dateFrom = value => (value ? String(value).slice(0, 10) : '');
  const formatAt = value => (value ? String(value).replace('T', ' ').slice(0, 16) : '-');
  const shortMetricLabel = label => (label || '').replace('온실 내부 ', '').replace(' 측정값', '');

  async function fetchJson(url, options = {}) {
    const res = await apiFetch(url, {
      ...options,
      headers: { Accept: 'application/json', ...(options.headers || {}) }
    });
    if (res.status === 401) {
      location.replace('/login');
      return { ok: false, status: 401, data: null };
    }
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!res.ok) {
      return { ok: false, status: res.status, data, message: data?.detail || '' };
    }
    return { ok: true, status: res.status, data };
  }

  // === 2. 환경변화 화면 렌더링 ===

  function renderLatestSummary(latest) {
    if (!latest) {
      return `<section class="panel env-latest-panel" aria-label="최근 측정 현황">
        <div class="panel-head">
          <div class="panel-head-title"><h2>최근 측정 현황</h2></div>
          <span class="counter">측정 기록 없음</span>
        </div>
        <div class="panel-body"><p class="empty">최근 측정된 환경 데이터가 없습니다.</p></div>
      </section>`;
    }

    const renderMetricCard = field => {
      const value = latest[field.key];
      const isEmpty = value === null || value === undefined;
      const iconSvg = `<svg class="env-kpi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SENSOR_ICONS[field.key] || ''}</svg>`;
      return `<div class="env-kpi-card ${field.group}">
        <div class="env-kpi-top">${iconSvg}<span class="env-kpi-label">${escapeHtml(shortMetricLabel(field.label))}</span></div>
        <strong class="env-kpi-value${isEmpty ? ' is-empty' : ''}">${isEmpty ? '미측정' : `${escapeHtml(String(value))}<small>${escapeHtml(field.unit)}</small>`}</strong>
      </div>`;
    };

    const airCards = MEASUREMENT_FIELDS.filter(field => field.group === 'is-air')
      .map(renderMetricCard)
      .join('');
    const substrateCards = MEASUREMENT_FIELDS.filter(field => field.group === 'is-sub')
      .map(renderMetricCard)
      .join('');

    return `<section class="panel env-latest-panel is-svg-iot" aria-label="최근 측정 현황">
      <div class="panel-head">
        <div class="panel-head-title">
          <h2>최근 측정 현황</h2>
          <span class="iot-live-pill"><span class="iot-live-dot" aria-hidden="true"></span>실시간 센서</span>
        </div>
        <span class="counter">기준 시각 ${escapeHtml(formatAt(latest.measuredAt))}</span>
      </div>
      <div class="panel-body env-kpi-groups">
        ${GREENHOUSE_BG_SVG}
        <div class="env-kpi-grid cols-5">${airCards}</div>
        <div class="env-kpi-grid cols-4">${substrateCards}</div>
      </div>
    </section>`;
  }

  function renderLineChart(rows, chartKey, filters) {
    const field =
      MEASUREMENT_FIELDS.find(item => item.key === chartKey) || MEASUREMENT_FIELDS[0];
    const hasRange = Boolean(filters.from || filters.to);
    const sortedRows = rows
      .slice()
      .sort((a, b) => String(a.measuredAt || '').localeCompare(String(b.measuredAt || '')));
    const currentDay = typeof today === 'function' ? today() : '';
    const targetDate = !hasRange
      ? sortedRows.some(row => dateFrom(row.measuredAt) === currentDay)
        ? currentDay
        : dateFrom(sortedRows.at(-1)?.measuredAt || '')
      : '';
    const scopedRows = targetDate
      ? sortedRows.filter(row => dateFrom(row.measuredAt) === targetDate)
      : sortedRows;
    const points = scopedRows.filter(
      row => row[field.key] !== null && row[field.key] !== undefined
    );

    let chartBody = '<p class="empty" style="padding:20px">그래프에 표시할 측정값이 없습니다.</p>';
    if (points.length) {
      const values = points.map(row => Number(row[field.key]));
      let minVal = Math.min(...values);
      let maxVal = Math.max(...values);
      if (minVal === maxVal) {
        minVal -= 1;
        maxVal += 1;
      }

      const padLeft = 48;
      const padRight = 20;
      const padTop = 16;
      const padBottom = 28;
      const width = 1080;
      const height = 230;
      const plotWidth = width - padLeft - padRight;
      const plotHeight = height - padTop - padBottom;

      const xAt = index =>
        points.length === 1
          ? padLeft + plotWidth / 2
          : padLeft + (index / (points.length - 1)) * plotWidth;
      const yAt = value =>
        padTop + plotHeight - ((value - minVal) / (maxVal - minVal)) * plotHeight;
      const coords = points.map((row, index) => ({
        x: xAt(index),
        y: yAt(Number(row[field.key])),
        row
      }));
      const polylinePoints = coords
        .map(point => `${point.x.toFixed(1)},${point.y.toFixed(1)}`)
        .join(' ');
      const areaPoints = `${coords[0].x.toFixed(1)},${(padTop + plotHeight).toFixed(1)} ${polylinePoints} ${coords.at(-1).x.toFixed(1)},${(padTop + plotHeight).toFixed(1)}`;
      const midVal = ((minVal + maxVal) / 2).toFixed(1);

      const gridSvg = [minVal, (minVal + maxVal) / 2, maxVal]
        .map(
          (value, index) =>
            `<line x1="${padLeft}" y1="${yAt(value).toFixed(1)}" x2="${width - padRight}" y2="${yAt(value).toFixed(1)}" stroke="#e1eae5" stroke-dasharray="${index === 0 ? 'none' : '3 3'}"/><text x="${padLeft - 8}" y="${(yAt(value) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#64748b">${index === 1 ? midVal : value.toFixed(1)}</text>`
        )
        .join('');

      const dotsSvg = coords
        .map((point, index) => {
          const isLast = index === coords.length - 1;
          const tooltip = `${escapeHtml(formatAt(point.row.measuredAt))} : ${escapeHtml(String(point.row[field.key]))} ${escapeHtml(field.unit)}`;
          if (isLast) {
            return `<circle cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="7" fill="rgba(31,122,76,0.16)"/><circle cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="4.2" fill="#1f7a4c" stroke="#ffffff" stroke-width="1.5"><title>${tooltip}</title></circle>`;
          }
          return `<circle cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="3.6" fill="#ffffff" stroke="#1f7a4c" stroke-width="2"><title>${tooltip}</title></circle>`;
        })
        .join('');

      const isSingleDay =
        Boolean(targetDate) ||
        dateFrom(points[0].measuredAt) === dateFrom(points.at(-1).measuredAt);
      const tickIndexes = [0, 0.25, 0.5, 0.75, 1]
        .map(ratio => Math.round((points.length - 1) * ratio))
        .filter((value, index, array) => array.indexOf(value) === index);
      const xLabelsSvg = tickIndexes
        .map(index => {
          const anchor = index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle';
          const text = isSingleDay
            ? formatAt(points[index].measuredAt).slice(11, 16)
            : formatAt(points[index].measuredAt).slice(5);
          return `<text x="${xAt(index).toFixed(1)}" y="${height - 7}" text-anchor="${anchor}" font-size="11" fill="#64748b">${escapeHtml(text)}</text>`;
        })
        .join('');

      chartBody = `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(shortMetricLabel(field.label))} 추이 그래프">
        <defs>
          <linearGradient id="envAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1f7a4c" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#1f7a4c" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        ${gridSvg}
        <polygon fill="url(#envAreaGrad)" points="${areaPoints}"/>
        <polyline fill="none" stroke="#1f7a4c" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round" points="${polylinePoints}"/>
        ${dotsSvg}
        ${xLabelsSvg}
      </svg>`;
    }

    const scopeLabel = targetDate
      ? `${targetDate === currentDay ? `오늘 ${targetDate}` : targetDate} · 측정 이력`
      : hasRange
        ? `${filters.from || '시작'} ~ ${filters.to || '종료'} · 측정 이력`
        : '전체 기간 · 측정 이력';
    const badgeLabel =
      field.unit === 'pH'
        ? shortMetricLabel(field.label)
        : `${shortMetricLabel(field.label)} (${field.unit})`;

    return `<div class="env-chart-toolbar">
      <div class="env-chart-meta">
        <span class="env-chart-badge">${escapeHtml(badgeLabel)}</span>
        <span class="counter">${escapeHtml(scopeLabel)} · 총 ${points.length}건</span>
      </div>
    </div>
    <div class="panel-body env-chart-body">${chartBody}</div>`;
  }

  // === 3. 환경변화 페이지 초기화 ===

  async function initEnvironmentListPage() {
    const houseSelect = byId('envGh');
    const cycleSelect = byId('envCycle');
    const metricSelect = byId('envChartMetric');
    if (!houseSelect || !cycleSelect || !metricSelect) return;

    const state = {
      houses: [],
      plans: [],
      latest: null,
      rows: [],
      filters: { from: '', to: '' },
      chartKey: MEASUREMENT_FIELDS[0].key,
      page: 1,
      pageSize: 7,
      requestSeq: 0
    };

    for (const field of MEASUREMENT_FIELDS) {
      const label = shortMetricLabel(field.label);
      metricSelect.add(new Option(`${label} (${field.unit})`, field.key));
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = `${label}(${field.unit})`;
      byId('envColumns').append(th);
    }

    if (typeof dateRangeControl === 'function' && typeof mountDateRangePicker === 'function') {
      byId('envPeriod').innerHTML = dateRangeControl('env', '', '');
      mountDateRangePicker('env');
    }

    function selectTab(chart) {
      byId('envTabChart').setAttribute('aria-selected', String(chart));
      byId('envTabTable').setAttribute('aria-selected', String(!chart));
      byId('envChart').hidden = !chart;
      byId('envMetricLabel').hidden = !chart;
      byId('envTable').hidden = chart;
    }

    function renderHistoryView() {
      const selectedPlan = state.plans.find(
        plan => String(plan.planId) === String(cycleSelect.value)
      );
      const statusBadge = byId('envStatus');
      const cropLabel = byId('envCrop');

      if (selectedPlan) {
        if (statusBadge) {
          statusBadge.hidden = false;
          statusBadge.textContent =
            PLAN_STATUS_LABELS[selectedPlan.planStatus] || selectedPlan.planStatus || '진행';
        }
        if (cropLabel) {
          const cropText = selectedPlan.cropName || '-';
          cropLabel.textContent = selectedPlan.varietyName
            ? `${cropText} (${selectedPlan.varietyName})`
            : cropText;
        }
      } else {
        if (statusBadge) statusBadge.hidden = true;
        if (cropLabel) cropLabel.textContent = '작기계획 없음';
      }

      const sortedRows = state.rows
        .slice()
        .sort((a, b) => String(b.measuredAt || '').localeCompare(String(a.measuredAt || '')));

      const counterEl = byId('envCount');
      if (counterEl) counterEl.textContent = `총 ${sortedRows.length}건`;

      byId('envLatest').innerHTML = renderLatestSummary(state.latest);
      byId('envChart').innerHTML = renderLineChart(sortedRows, state.chartKey, state.filters);

      const body = byId('envRows');
      body.replaceChildren();
      const start = (state.page - 1) * state.pageSize;
      sortedRows.slice(start, start + state.pageSize).forEach((reading, index) => {
        const row = body.insertRow();
        row.insertCell().textContent = sortedRows.length - start - index;
        row.insertCell().textContent = formatAt(reading.measuredAt);
        for (const field of MEASUREMENT_FIELDS) {
          const cell = row.insertCell();
          cell.className = 'tnum';
          cell.textContent = reading[field.key] ?? '미측정';
        }
      });

      if (!sortedRows.length) {
        const cell = body.insertRow().insertCell();
        cell.colSpan = MEASUREMENT_FIELDS.length + 2;
        cell.className = 'empty';
        cell.textContent = selectedPlan
          ? '해당 조건의 측정 기록이 없습니다.'
          : '조회 가능한 작기계획이 없습니다.';
      }

      renderPagination(
        byId('envPages'),
        state.page,
        Math.ceil(sortedRows.length / state.pageSize),
        next => {
          state.page = next;
          renderHistoryView();
        }
      );
    }

    async function loadSelectedPlanHistory() {
      const planId = cycleSelect.value;
      const seq = ++state.requestSeq;
      if (!planId) {
        state.latest = null;
        state.rows = [];
        state.page = 1;
        renderHistoryView();
        return;
      }

      const params = new URLSearchParams();
      if (state.filters.from) params.set('startDate', state.filters.from);
      if (state.filters.to) params.set('endDate', state.filters.to);
      const query = params.toString() ? `?${params.toString()}` : '';

      const baseUrl = `/api/cultivation-plans/${encodeURIComponent(planId)}/environment-history`;
      const [latestRes, historyRes] = await Promise.all([
        fetchJson(`${baseUrl}/latest`),
        fetchJson(`${baseUrl}${query}`)
      ]);

      if (seq !== state.requestSeq) return;

      if (!latestRes.ok || !historyRes.ok) {
        notify('환경변화 이력을 불러오지 못했습니다.');
        state.latest = null;
        state.rows = [];
      } else {
        state.latest = latestRes.data || null;
        state.rows = Array.isArray(historyRes.data) ? historyRes.data : [];
      }

      state.page = 1;
      renderHistoryView();
    }

    function planMatchesHouse(plan, house) {
      if (!plan || !house) return false;
      if (plan.greenhouseId != null && house.greenhouseId != null) {
        return String(plan.greenhouseId) === String(house.greenhouseId);
      }
      return Boolean(
        plan.greenhouseName &&
          house.greenhouseName &&
          String(plan.greenhouseName).trim() === String(house.greenhouseName).trim()
      );
    }

    function populateCyclesForSelectedHouse() {
      const houseId = houseSelect.value;
      const selectedHouse = state.houses.find(
        house => String(house.greenhouseId) === String(houseId)
      );
      const plans = state.plans.filter(plan => planMatchesHouse(plan, selectedHouse));
      cycleSelect.replaceChildren();
      if (!plans.length) {
        cycleSelect.add(new Option('등록된 작기계획이 없습니다', ''));
        cycleSelect.disabled = true;
      } else {
        cycleSelect.disabled = false;
        plans.forEach(plan => {
          const statusLabel = PLAN_STATUS_LABELS[plan.planStatus] || plan.planStatus;
          const label = statusLabel ? `${plan.planName} (${statusLabel})` : plan.planName;
          cycleSelect.add(new Option(label, String(plan.planId)));
        });
      }
      loadSelectedPlanHistory();
    }

    houseSelect.addEventListener('change', populateCyclesForSelectedHouse);
    cycleSelect.addEventListener('change', loadSelectedPlanHistory);
    byId('envDoFilter').addEventListener('click', () => {
      const from = byId('envFrom')?.value || '';
      const to = byId('envTo')?.value || '';
      if (from && to && from > to) {
        notify('측정 시작일과 종료일을 확인하세요.');
        return;
      }
      state.filters.from = from;
      state.filters.to = to;
      loadSelectedPlanHistory();
    });
    metricSelect.addEventListener('change', () => {
      state.chartKey = metricSelect.value;
      renderHistoryView();
    });
    byId('envTabChart').addEventListener('click', () => selectTab(true));
    byId('envTabTable').addEventListener('click', () => selectTab(false));

    try {
      const [housesRes, plansRes] = await Promise.all([
        fetchJson('/api/greenhouses'),
        fetchJson('/api/cultivation-plans')
      ]);
      if (!housesRes.ok || !plansRes.ok) {
        notify('온실 및 작기 목록을 불러오지 못했습니다.');
        renderHistoryView();
        return;
      }

      state.houses = Array.isArray(housesRes.data) ? housesRes.data : [];
      state.plans = Array.isArray(plansRes.data) ? plansRes.data : [];

      if (!state.houses.length && state.plans.length) {
        const seen = new Map();
        state.plans.forEach(plan => {
          if (plan.greenhouseId != null && !seen.has(plan.greenhouseId)) {
            seen.set(plan.greenhouseId, {
              greenhouseId: plan.greenhouseId,
              greenhouseName: plan.greenhouseName || `온실 #${plan.greenhouseId}`
            });
          }
        });
        state.houses = Array.from(seen.values());
      }

      houseSelect.replaceChildren();
      if (!state.houses.length) {
        houseSelect.add(new Option('등록된 온실이 없습니다', ''));
        houseSelect.disabled = true;
      } else {
        houseSelect.disabled = false;
        state.houses.forEach(house => {
          houseSelect.add(new Option(house.greenhouseName, String(house.greenhouseId)));
        });
        const firstHouseWithPlan = state.houses.find(house =>
          state.plans.some(plan => planMatchesHouse(plan, house))
        );
        if (firstHouseWithPlan) {
          houseSelect.value = String(firstHouseWithPlan.greenhouseId);
        }
      }

      populateCyclesForSelectedHouse();
    } catch {
      notify('온실 및 작기 정보를 불러오는 중 오류가 발생했습니다.');
      renderHistoryView();
    }
  }

  // === 4. 환경이슈 화면 보조 ===

  async function populateFilterOptions(houseSelectId, cycleSelectId) {
    const houseSelect = byId(houseSelectId);
    const cycleSelect = byId(cycleSelectId);
    if (!houseSelect && !cycleSelect) return;

    try {
      const [housesRes, plansRes] = await Promise.all([
        houseSelect ? fetchJson('/api/greenhouses') : null,
        cycleSelect ? fetchJson('/api/cultivation-plans') : null
      ]);

      if (housesRes?.ok && houseSelect && Array.isArray(housesRes.data)) {
        houseSelect.innerHTML = [
          '<option value="">전체 온실</option>',
          ...housesRes.data.map(
            h =>
              `<option value="${escapeHtml(String(h.greenhouseId))}">${escapeHtml(h.greenhouseName)}</option>`
          )
        ].join('');
      }

      if (plansRes?.ok && cycleSelect && Array.isArray(plansRes.data)) {
        cycleSelect.innerHTML = [
          '<option value="">전체 작기계획</option>',
          ...plansRes.data.map(
            p =>
              `<option value="${escapeHtml(String(p.planId))}">${escapeHtml(p.planName)}</option>`
          )
        ].join('');
      }
    } catch {
      // 환경이슈 API 미연동 상태에서는 기본 옵션만 유지
    }
  }

  function issueBadgeClass(status) {
    if (status === '조치 완료') return 'bg-light-success';
    if (status === '조치중') return 'bg-light-warning';
    return 'bg-light-danger';
  }

  function formatIssueDateTime(value) {
    return value ? String(value).replace('T', ' ').slice(0, 16) : '—';
  }

  function formatIssueValue(value) {
    if (value == null || value === '') return '—';
    const num = Number(value);
    return Number.isFinite(num) ? num.toFixed(2).replace(/\.00$/, '') : String(value);
  }

  async function initEnvironmentIssuePage() {
    const form = byId('issueFilters');
    const cycleSelect = byId('ifCycle');
    const statusSelect = byId('ifStatus');
    const resetBtn = byId('ifReset');
    const totalEl = byId('issueTotal');
    const tbody = byId('issueRows');
    const pagination = byId('issuePagination');
    const actionPanel = byId('issueActionPanel');
    const actionSummary = byId('issueActionSummary');
    const actionForm = byId('issueActionForm');
    const nextStatusSelect = byId('issueNextStatus');
    const actionContentInput = byId('issueActionContent');
    const actionCancelBtn = byId('issueActionCancelBtn');
    const actionCloseBtn = byId('issueActionCloseBtn');

    if (!form || !tbody) return;

    let currentPage = 1;
    let currentItems = [];
    let activeIssueId = null;

    await populateFilterOptions(null, 'ifCycle');

    function closeActionPanel() {
      activeIssueId = null;
      if (actionPanel) actionPanel.hidden = true;
    }

    function openActionPanel(issue) {
      if (!issue || !actionPanel) return;
      activeIssueId = issue.issueId;
      if (actionSummary) {
        actionSummary.innerHTML = `
          <div><strong>${escapeHtml(issue.issueType || '환경')}</strong> · ${escapeHtml(issue.issueMessage || '—')}</div>
          <div>${escapeHtml(formatIssueDateTime(issue.occurredAt))} · ${escapeHtml(issue.greenhouseName || '—')} (${escapeHtml(issue.planName || '작기계획')})</div>
        `;
      }
      if (nextStatusSelect) nextStatusSelect.value = issue.issueStatus || '발생';
      if (actionContentInput) actionContentInput.value = issue.actionContent || '';
      actionPanel.hidden = false;
      actionPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function buildQuery(page) {
      const query = new URLSearchParams();
      if (cycleSelect?.value) query.set('planId', cycleSelect.value);
      if (statusSelect?.value && statusSelect.value !== 'all') query.set('issueStatus', statusSelect.value);
      query.set('page', String(page));
      query.set('size', '10');
      return query;
    }

    function renderIssueRows(items) {
      currentItems = items || [];
      if (!currentItems.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty">조회된 환경 이슈가 없습니다.</td></tr>';
        return;
      }

      tbody.innerHTML = currentItems
        .map(issue => {
          const status = issue.issueStatus || '발생';
          return `
            <tr>
              <td class="col-date">${escapeHtml(formatIssueDateTime(issue.occurredAt))}</td>
              <td>${escapeHtml(issue.greenhouseName || '—')} · ${escapeHtml(issue.planName || '—')}</td>
              <td class="col-type">${escapeHtml(issue.issueType || '—')}</td>
              <td class="tnum col-val">${escapeHtml(formatIssueValue(issue.issueValue))}</td>
              <td>${escapeHtml(issue.issueMessage || '—')}</td>
              <td class="col-status"><span class="krds-badge ${issueBadgeClass(status)}">${escapeHtml(status)}</span></td>
              <td class="col-status">
                <button type="button" class="btn xs" data-issue-manage="${escapeHtml(String(issue.issueId))}">조치</button>
              </td>
            </tr>
          `;
        })
        .join('');
    }

    async function loadIssues(page = 1) {
      currentPage = page;
      const res = await fetchJson('/api/environment-issues/page?' + buildQuery(page).toString());
      if (!res.ok || !res.data) {
        if (totalEl) totalEl.textContent = '0';
        renderPagination(pagination, 1, 0);
        tbody.innerHTML = `<tr><td colspan="7" class="empty" role="alert">${escapeHtml(res.message || '환경 이슈를 불러오지 못했습니다.')}</td></tr>`;
        return;
      }

      const result = res.data;
      if (result.totalPages && page > result.totalPages) {
        return loadIssues(result.totalPages);
      }
      if (totalEl) totalEl.textContent = String(result.total ?? 0);
      renderIssueRows(result.items);
      renderPagination(pagination, result.page, result.totalPages, next => loadIssues(next));
    }

    tbody.addEventListener('click', event => {
      const btn = event.target.closest('[data-issue-manage]');
      if (!btn) return;
      const id = Number(btn.dataset.issueManage);
      const found = currentItems.find(item => Number(item.issueId) === id);
      if (found) openActionPanel(found);
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      closeActionPanel();
      loadIssues(1);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        closeActionPanel();
        loadIssues(1);
      });
    }

    if (actionCancelBtn) actionCancelBtn.addEventListener('click', closeActionPanel);
    if (actionCloseBtn) actionCloseBtn.addEventListener('click', closeActionPanel);

    if (actionForm) {
      actionForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!activeIssueId) return;

        const payload = {
          issueStatus: nextStatusSelect?.value || '발생',
          actionContent: actionContentInput?.value || ''
        };
        const res = await fetchJson(`/api/environment-issues/${encodeURIComponent(activeIssueId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!res.ok) {
          notify(res.message || '환경 이슈 조치 저장에 실패했습니다.');
          return;
        }

        notify('환경 이슈 조치 내역을 저장했습니다.');
        closeActionPanel();
        await loadIssues(currentPage);
      });
    }

    await loadIssues(1);

    const requestedIssueId = Number(new URLSearchParams(location.search).get('issueId'));
    if (requestedIssueId) {
      const inPage = currentItems.find(item => Number(item.issueId) === requestedIssueId);
      if (inPage) {
        openActionPanel(inPage);
      } else {
        const detailRes = await fetchJson(`/api/environment-issues/${encodeURIComponent(requestedIssueId)}`);
        if (detailRes.ok && detailRes.data) {
          openActionPanel(detailRes.data);
        }
      }
    }
  }

  // === 5. 엔트리포인트 ===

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

    const page = document.body?.dataset?.page;
    if (page === 'issue-list') {
      setCurrentMenu('issue-list');
      await initEnvironmentIssuePage();
      return;
    }

    setCurrentMenu('env-list');
    await initEnvironmentListPage();
  });
})();
