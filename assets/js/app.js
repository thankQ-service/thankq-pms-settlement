/* 땡큐캠핑 파트너센터 — 예약정산자료 리뉴얼 화면 */
(function () {
  'use strict';

  var TQ = window.TQ;
  var doc = document;

  function $(s, el) { return (el || doc).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); }
  function num(n) { return (n || 0).toLocaleString('ko-KR'); }
  function won(n) { return num(n) + '원'; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  var state = {
    year: 2026,
    full: false,
    hideZero: true,
    month: null,
    rows: [],
    filtered: [],
    visible: 150,
    filters: { status: 'all', pay: 'all', q: '' },
    lastFocus: null
  };
  var cache = {};

  /* ─────────────── 메뉴 정의 (기존 파트너센터 구조 그대로) ─────────────── */
  var MENU = [
    { id: 'res', label: '예약관리', icon: 'cal', count: 8,
      items: ['예약현황', '입금현황', '환불현황', '취소현황', '방막현황', '추가신청현황', '장박등록', '월별예약현황'] },
    { id: 'sales', label: '매출관리', icon: 'chart', count: 14, open: true,
      items: ['예약정산달력', '예약정산자료', '땡큐캠핑수수료', '적립금/쿠폰정산', '수수료통합자료', '일별매출현황',
        '월별매출현황', '업체쿠폰이용내역', '시설상품결제', '시설상품정보', '시설매출현황', '시설매출자료', '정산리포트', 'Q머니 입출내역'],
      current: '예약정산자료' },
    { id: 'camper', label: '캠퍼관리', icon: 'users', count: 4 },
    { id: 'camp', label: '캠핑장관리', icon: 'tent', count: 16 },
    { id: 'oper', label: '운영설정', icon: 'gear', count: 13 },
    { id: 'mkt', label: '마케팅', icon: 'megaphone', count: 8 },
    { id: 'sms', label: '문자관리', icon: 'msg', count: 5 },
    { id: 'stay', label: '입실관리', icon: 'door', count: 1 }
  ];

  var ICONS = {
    cal: '<path d="M4 6.5h16v13H4zM4 10h16M8 4v3M16 4v3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    chart: '<path d="M4 19V6M4 19h16M8 19v-6M12.5 19V8M17 19v-9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    users: '<circle cx="9" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6S14 16 14.6 19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M15.5 6.4a3 3 0 0 1 0 5.6M17 14.6c2 .5 3.2 2 3.6 4.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    tent: '<path d="M3 19h18L12 5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 11.5L15.6 19H8.4z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
    gear: '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 4v2.2M12 17.8V20M4 12h2.2M17.8 12H20M6.3 6.3l1.6 1.6M16.1 16.1l1.6 1.6M17.7 6.3l-1.6 1.6M7.9 16.1l-1.6 1.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    megaphone: '<path d="M4 10.5v3l3 .8V9.7zM7 9.7l10-3.7v12l-10-3.7zM17 9v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    msg: '<path d="M4 5.5h16v11H9l-4 3.2v-3.2H4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 9.5h8M8 12.5h5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    door: '<path d="M6 4h9v16H6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M15 10.5h3v9.5h-3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12.4" cy="12" r=".9" fill="currentColor"/>'
  };
  function icon(name) { return '<svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>'; }

  /* ─────────────── 열 정의 (기존 19개 항목) ─────────────── */
  var COLUMNS = [
    { key: 'label', label: '정산월', kind: 'text', core: true, first: true },
    { key: 'count', label: '총예약건수', kind: 'count', core: true },
    { key: 'book', label: '총예약금액', kind: 'money', core: true },
    { key: 'coupon', label: '땡큐쿠폰', kind: 'money', hint: '땡큐캠핑 쿠폰으로 할인된 금액' },
    { key: 'partnerCoupon', label: '제휴쿠폰', kind: 'money', hint: '제휴 채널 쿠폰 할인 금액' },
    { key: 'vendorCoupon', label: '업체쿠폰', kind: 'money', hint: '캠핑장 자체 쿠폰 할인 금액' },
    { key: 'point', label: '포인트결제', kind: 'money', hint: 'Q머니·적립금으로 결제된 금액' },
    { key: 'pay', label: '결제금액', kind: 'money', core: true, hint: '정산 대상 결제금액(취소 건 제외)' },
    { key: 'fee', label: '수수료(결제+이용)', kind: 'money', core: true, hint: 'PG수수료 + 이용수수료' },
    { key: 'settle', label: '정산금액', kind: 'money', hint: '결제금액 − 수수료' },
    { key: 'adjSettle', label: '변경정산금액', kind: 'money', hint: '변경·취소로 다시 계산된 정산금액' },
    { key: 'rental', label: '렌탈비용', kind: 'money', hint: '장비 렌탈 비용' },
    { key: 'ded', label: '공제금액', kind: 'money', core: true, hint: '현장 결제 등으로 공제된 금액(정산 시 가산)' },
    { key: 'dedFee', label: '공제수수료', kind: 'money', hint: '공제금액에 대한 수수료' },
    { key: 'refundFee', label: '환원수수료', kind: 'money', hint: '다음 정산 회차에 환원되는 수수료' },
    { key: 'monthFee', label: '월이용수수료', kind: 'money', hint: '월 정액 이용수수료' },
    { key: 'bill', label: '청구금액', kind: 'money', hint: '수수료 + 공제수수료' },
    { key: 'net', label: '총정산금액', kind: 'money', core: true, strong: true, hint: '결제금액 + 땡큐쿠폰 + 포인트 − 수수료 − 공제수수료 + 공제금액' },
    { key: 'memo', label: '비고', kind: 'text' }
  ];

  /* ─────────────── 공통 UI ─────────────── */
  function toast(msg) {
    var wrap = $('#toasts');
    var t = doc.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 6.5v4.4M10 13.6v.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span></span>';
    t.querySelector('span').textContent = msg;
    wrap.appendChild(t);
    setTimeout(function () { t.classList.add('is-out'); }, 2400);
    setTimeout(function () { t.remove(); }, 2800);
  }

  function announce(msg) {
    var live = $('#liveRegion');
    if (live) live.textContent = msg;
  }

  /* ─────────────── 사이드바 ─────────────── */
  function renderSidebar() {
    var html = '';
    MENU.forEach(function (g) {
      var open = !!g.open;
      html += '<div class="nav-group' + (open ? ' is-open' : '') + '">';
      html += '<button class="nav-group-btn" type="button" data-group="' + g.id + '" aria-expanded="' + open + '" aria-controls="sub-' + g.id + '">'
        + icon(g.icon)
        + '<span class="ng-label">' + g.label + '</span>'
        + '<span class="ng-count">' + g.count + '</span>'
        + '<svg class="ng-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        + '</button>';
      html += '<ul class="nav-sub" id="sub-' + g.id + '"' + (open ? '' : ' hidden') + '>';
      if (g.items) {
        g.items.forEach(function (name) {
          var cur = g.current === name;
          html += '<li><button type="button" class="nav-item' + (cur ? ' is-current' : '') + '"'
            + (cur ? ' aria-current="page"' : '')
            + ' data-menu="' + name + '">' + name
            + (cur ? '<span class="nav-dot" aria-hidden="true"></span>' : '')
            + '</button></li>';
        });
      } else {
        html += '<li><p class="nav-note">하위 메뉴는 이번 리뉴얼 범위에서 제외되어 있어요.</p></li>';
      }
      html += '</ul></div>';
    });
    $('#sideNav').innerHTML = html;
  }

  function bindSidebar() {
    $('#sideNav').addEventListener('click', function (e) {
      var gbtn = e.target.closest('.nav-group-btn');
      if (gbtn) {
        var group = gbtn.closest('.nav-group');
        var open = group.classList.toggle('is-open');
        gbtn.setAttribute('aria-expanded', String(open));
        var sub = group.querySelector('.nav-sub');
        if (sub) sub.hidden = !open;
        return;
      }
      var item = e.target.closest('.nav-item');
      if (item) {
        if (item.classList.contains('is-current')) return;
        toast('“' + item.dataset.menu + '” 화면은 이번 데모 범위가 아니에요. 예약정산자료 화면만 제공합니다.');
        closeDrawer();
      }
    });
  }

  /* ─────────────── 모바일 서랍 ─────────────── */
  function openDrawer() {
    doc.body.classList.add('drawer-open');
    $('#menuToggle').setAttribute('aria-expanded', 'true');
    $('#scrim').hidden = false;
    var first = $('#sidebar .nav-group-btn');
    if (first) first.focus();
  }
  function closeDrawer() {
    doc.body.classList.remove('drawer-open');
    $('#menuToggle').setAttribute('aria-expanded', 'false');
    $('#scrim').hidden = true;
  }

  /* ─────────────── 팝오버 (업체·사용자) ─────────────── */
  function closePops(except) {
    [['#campBtn', '#campMenu'], ['#userBtn', '#userMenu']].forEach(function (pair) {
      if (except && pair[0] === except) return;
      var b = $(pair[0]), m = $(pair[1]);
      if (b && m && !m.hidden) { m.hidden = true; b.setAttribute('aria-expanded', 'false'); }
    });
  }
  function bindPops() {
    $('#campBtn').addEventListener('click', function () {
      var m = $('#campMenu'); var open = m.hidden;
      closePops('#campBtn');
      m.hidden = !open;
      this.setAttribute('aria-expanded', String(open));
    });
    $('#userBtn').addEventListener('click', function () {
      var m = $('#userMenu'); var open = m.hidden;
      closePops('#userBtn');
      m.hidden = !open;
      this.setAttribute('aria-expanded', String(open));
    });
    doc.addEventListener('click', function (e) {
      if (e.target.closest('.pop-wrap') || e.target.closest('.camp-menu') || e.target.closest('.user-menu')) return;
      closePops();
    });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePops(); });
  }

  /* ─────────────── 상단·기타 데모 버튼 ─────────────── */
  function bindDemoLinks() {
    doc.addEventListener('click', function (e) {
      var a = e.target.closest('[data-demo]');
      if (!a) return;
      e.preventDefault();
      closePops();
      var label = a.dataset.demo;
      toast('“' + label + '” 화면은 이번 데모 범위가 아니에요. 예약정산자료 리뉴얼 시안만 제공합니다.');
    });
    var fav = $('#favBtn');
    var saved = localStorage.getItem('tq_settle_fav') === '1';
    fav.setAttribute('aria-pressed', String(saved));
    fav.classList.toggle('is-on', saved);
    fav.addEventListener('click', function () {
      var on = this.getAttribute('aria-pressed') !== 'true';
      this.setAttribute('aria-pressed', String(on));
      this.classList.toggle('is-on', on);
      localStorage.setItem('tq_settle_fav', on ? '1' : '0');
      this.setAttribute('aria-label', on ? '현재 페이지를 즐겨찾기에서 빼기' : '현재 페이지를 즐겨찾기에 추가');
      toast(on ? '예약정산자료를 즐겨찾기에 추가했어요.' : '즐겨찾기에서 뺐어요.');
    });
    $('#menuToggle').addEventListener('click', function () {
      if (doc.body.classList.contains('drawer-open')) closeDrawer(); else openDrawer();
    });
    $('#scrim').addEventListener('click', closeDrawer);
  }

  /* ─────────────── 요약 계산 ─────────────── */
  function yearStats(year) {
    var data = TQ.years[year];
    var t = TQ.totals[year];
    var prevYear = year === 2026 ? 2025 : 2026;
    var p = TQ.totals[prevYear];
    return {
      data: data, t: t, prev: p, prevYear: prevYear,
      countDelta: p.count ? (t.count - p.count) / p.count * 100 : 0,
      payRatio: t.book ? t.pay / t.book * 100 : 0,
      feeRatio: t.pay ? t.fee / t.pay * 100 : 0,
      netRatio: t.pay ? t.net / t.pay * 100 : 0,
      tax: Math.round((t.fee + t.dedFee) * 1.1)
    };
  }

  function sparkline(data) {
    var max = Math.max.apply(null, data.map(function (r) { return r.net; }));
    var w = 4, gap = 3, h = 30;
    var bars = data.map(function (r, i) {
      var bh = Math.max(3, Math.round(r.net / max * h));
      return '<rect x="' + (i * (w + gap)) + '" y="' + (h - bh) + '" width="' + w + '" height="' + bh + '" rx="1.5"></rect>';
    }).join('');
    var width = data.length * (w + gap) - gap;
    return '<svg class="spark" viewBox="0 0 ' + width + ' ' + h + '" width="' + width + '" height="' + h + '" aria-hidden="true" focusable="false">' + bars + '</svg>';
  }

  /* ─────────────── 화면 렌더 ─────────────── */
  function renderPage() {
    var s = yearStats(state.year);
    var t = s.t;
    var y = state.year;

    var kpis = [
      {
        label: '총 예약 건수', value: num(t.count), unit: '건', ico: 'ticket',
        sub: '<span class="delta ' + (s.countDelta >= 0 ? 'up' : 'down') + '">' + (s.countDelta >= 0 ? '▲' : '▼') + ' '
          + Math.abs(s.countDelta).toFixed(1) + '%</span> ' + s.prevYear + '년 ' + num(s.prev.count) + '건'
      },
      {
        label: '결제금액 합계', value: num(t.pay), unit: '원', ico: 'card',
        sub: '총예약금액 ' + num(t.book) + '원의 ' + s.payRatio.toFixed(1) + '%'
      },
      {
        label: '수수료 합계', value: num(t.fee), unit: '원', ico: 'percent',
        sub: '결제금액의 ' + s.feeRatio.toFixed(2) + '% · 공제수수료 ' + num(t.dedFee) + '원'
      },
      {
        label: '총 정산금액', value: num(t.net), unit: '원', ico: 'wallet', spark: true,
        sub: '결제금액의 ' + s.netRatio.toFixed(1) + '% · ' + y + '년 12개월'
      }
    ];

    var kpiHtml = kpis.map(function (k) {
      return '<article class="kpi">'
        + '<div class="kpi-top"><span class="kpi-label">' + k.label + '</span>'
        + '<span class="kpi-ico" aria-hidden="true">' + kIco(k.ico) + '</span></div>'
        + '<p class="kpi-value"><strong>' + k.value + '</strong><span class="kpi-unit">' + k.unit + '</span></p>'
        + (k.spark ? '<div class="kpi-spark">' + sparkline(s.data) + '</div>' : '')
        + '<p class="kpi-sub">' + k.sub + '</p>'
        + '</article>';
    }).join('');

    var mixHtml = [
      ['땡큐쿠폰', won(t.coupon)], ['포인트결제', won(t.point)],
      ['공제금액', won(t.ded)], ['공제수수료', won(t.dedFee)],
      ['세금계산서 발행액', won(s.tax)]
    ].map(function (p, i) {
      return '<div class="mix-item"><span class="mix-label">' + p[0] + '</span><strong class="mix-value">' + p[1] + '</strong>'
        + (i === 4 ? '<span class="mix-tag">부가세 포함</span>' : '') + '</div>';
    }).join('');

    var html = ''
      + '<header class="page-head">'
      + '  <div class="ph-txt">'
      + '    <div class="ph-title-row"><h1>예약정산자료</h1><span class="ph-badge">매주 수요일 정산</span></div>'
      + '    <p class="ph-sub">' + TQ.camp.name + ' · ' + y + '년 정산 내역 · 월별로 정산 결과를 확인하고 건별 내역을 열어 볼 수 있어요.</p>'
      + '  </div>'
      + '  <div class="ph-actions">'
      + '    <div class="field">'
      + '      <label class="field-label" for="yearSelect">정산연도</label>'
      + '      <div class="select-wrap">'
      + '        <select id="yearSelect" aria-describedby="yearHint">'
      + TQ.yearsDesc.map(function (yy) {
        return '<option value="' + yy + '"' + (yy === y ? ' selected' : '') + '>' + yy + '년</option>';
      }).join('')
      + '        </select>'
      + '        <svg class="sel-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
      + '      </div>'
      + '    </div>'
      + '    <button class="btn btn-primary" id="exportSummary" type="button">' + svgDownload() + '엑셀출력</button>'
      + '  </div>'
      + '</header>'
      + '<p class="sr-only" id="yearHint">2025년과 2026년 정산 자료를 선택할 수 있습니다.</p>'
      + '<section class="kpis" aria-label="' + y + '년 연간 요약">' + kpiHtml + '</section>'
      + '<section class="mixbar" aria-label="연간 정산 구성">' + mixHtml + '</section>'
      + '<section class="card table-card" aria-labelledby="tblTitle">'
      + '  <div class="table-bar">'
      + '    <h2 class="sr-only" id="tblTitle">월별 정산표</h2>'
      + '    <div class="tb-left">'
      + '      <button class="btn btn-ghost" id="fullToggle" type="button" aria-pressed="' + state.full + '">'
      + '        <svg class="btn-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
      + '        <span id="fullToggleText">' + (state.full ? '핵심 항목만 보기' : '전체 19개 항목 보기') + '</span>'
      + '      </button>'
      + '      <label class="check" id="zeroWrap"' + (state.full ? '' : ' hidden') + '><input type="checkbox" id="zeroToggle" checked /> <span>0원 항목 숨기기</span></label>'
      + '    </div>'
      + '    <div class="tb-right"><span class="tb-meta" id="tbMeta">' + (state.full ? '19개 항목 · 좌우로 밀어서 보기' : '12개월 · 합계 포함') + '</span></div>'
      + '  </div>'
      + '  <div class="tbl-shell">'
      + '    <div class="tbl-wrap" id="tblWrap">' + tableHtml(s) + '</div>'
      + '    <div class="tbl-fade" id="tblFade" hidden></div>'
      + '  </div>'
      + '  <div class="mcards" id="mcards">' + cardsHtml(s) + '</div>'
      + '  <div class="table-note">'
      + '    <p><strong>정산 안내</strong> · 총정산금액 = 결제금액 + 땡큐쿠폰 + 포인트결제 − 수수료(결제+이용) − 공제수수료 + 공제금액</p>'
      + '    <p>정산은 매주 수요일 진행되며, 이번 달(12월)은 정산이 진행 중이라 예정 금액으로 표시됩니다. 표시된 금액은 데모 데이터입니다.</p>'
      + '  </div>'
      + '</section>'
      + '<div class="sr-only" id="liveRegion" role="status" aria-live="polite"></div>';

    $('#view').innerHTML = html;
    bindPage();
  }

  function kIco(name) {
    var p = {
      ticket: '<path d="M5.5 3.5h9v13l-2.2-1.5-2.3 1.5-2.3-1.5-2.2 1.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 7.2h4.2M8 10h5.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
      card: '<rect x="3" y="6" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3 9.5h14M6.5 12.5h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
      percent: '<path d="M6 14L14 6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="6.6" cy="6.6" r="2.1" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="13.4" cy="13.4" r="2.1" fill="none" stroke="currentColor" stroke-width="1.5"/>',
      wallet: '<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h9a2 2 0 0 1 2 2v1" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="3.5" y="7.5" width="13" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="13" cy="11.5" r="1" fill="currentColor"/>'
    };
    return '<svg viewBox="0 0 20 20" width="20" height="20">' + (p[name] || '') + '</svg>';
  }
  function svgDownload() {
    return '<svg class="btn-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v8m0 0l-3-3m3 3l3-3M4 14v2.2h12V14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function visibleColumns() {
    var cols = COLUMNS.filter(function (c) { return state.full ? true : c.core; });
    if (state.full && state.hideZero) {
      var data = TQ.years[state.year];
      cols = cols.filter(function (c) {
        if (c.kind !== 'money') return true;
        return data.some(function (r) { return r[c.key] !== 0; });
      });
    }
    return cols;
  }

  function cellText(col, val) {
    if (col.kind === 'text') return val || '';
    if (col.kind === 'count') return num(val);
    return num(val);
  }

  function tableHtml(s) {
    var cols = visibleColumns();
    var head = cols.map(function (c) {
      var cls = 'th-' + c.kind + (c.first ? ' col-first' : '') + (c.strong ? ' th-strong' : '');
      var unit = c.kind === 'money' ? '<span class="th-unit">원</span>' : (c.kind === 'count' ? '<span class="th-unit">건</span>' : '');
      var hint = c.hint ? ' title="' + c.hint + '"' : '';
      return '<th scope="col" class="' + cls + '"' + hint + '>' + c.label + unit + '</th>';
    }).join('');
    head += '<th scope="col" class="th-action">상세</th>';

    var rowsHtml = s.data.slice().reverse().map(function (r) {
      var tds = cols.map(function (c) {
        var cls = 'td-' + c.kind + (c.first ? ' col-first' : '') + (c.strong ? ' td-strong' : '');
        if (c.kind === 'money') {
          return '<td class="' + cls + (r[c.key] === 0 ? ' is-zero' : '') + '"><span class="num">' + num(r[c.key]) + '</span></td>';
        }
        if (c.kind === 'count') return '<td class="' + cls + '"><span class="num">' + num(r[c.key]) + '</span></td>';
        if (c.key === 'label') {
          return '<td class="' + cls + '"><span class="m-label">' + r.month.slice(0, 4) + '<span class="m-dot">.</span>' + r.month.slice(5, 7) + '</span>'
            + (r.memo ? '<span class="m-flag">진행중</span>' : '') + '</td>';
        }
        return '<td class="' + cls + '">' + (r[c.key] || '') + '</td>';
      }).join('');
      return '<tr>'
        + tds
        + '<td class="td-action"><button class="row-action" type="button" data-month="' + r.month + '" aria-label="' + r.month.slice(0, 4) + '년 ' + (+r.month.slice(5, 7)) + '월 월별 내역 보기">'
        + '<span>월별내역</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button></td>'
        + '</tr>';
    }).join('');

    var t = s.t;
    var totals = cols.map(function (c) {
      var cls = 'td-' + c.kind + (c.first ? ' col-first' : '') + (c.strong ? ' td-strong' : '');
      if (c.key === 'label') return '<td class="' + cls + '"><span class="m-label">합계</span></td>';
      if (c.kind === 'text') return '<td class="' + cls + '"></td>';
      return '<td class="' + cls + '"><span class="num">' + num(t[c.key]) + '</span></td>';
    }).join('');

    return '<table class="dtable" aria-describedby="tblTitle">'
      + '<caption class="sr-only">' + state.year + '년 월별 예약정산자료 — ' + cols.length + '개 항목</caption>'
      + '<thead><tr>' + head + '</tr></thead>'
      + '<tbody>' + rowsHtml + '</tbody>'
      + '<tfoot><tr>' + totals + '<td class="td-action"></td></tr></tfoot>'
      + '</table>';
  }

      function cardsHtml(s) {
        var cols = visibleColumns().filter(function (c) {
          if (c.key === 'label') return false;
          /* 기본 보기: 건수는 머리글 배지, 총정산금액은 상단 강조 영역에 이미 표시 */
          if (!state.full && (c.key === 'count' || c.key === 'net')) return false;
          return true;
        });
        return s.data.slice().reverse().map(function (r) {
          var items = cols.map(function (c) {
            var v = c.kind === 'text' ? (r[c.key] || '—') : num(r[c.key]) + (c.kind === 'money' ? '원' : c.kind === 'count' ? '건' : '');
            var zero = (c.kind === 'money' || c.kind === 'count') && r[c.key] === 0;
            return '<div class="mc-item' + (c.strong ? ' is-strong' : '') + (zero ? ' is-zero' : '') + '">'
              + '<dt>' + c.label + '</dt><dd>' + v + '</dd></div>';
          }).join('');
          return '<article class="mcard">'
            + '<header class="mc-head"><h3>' + r.month.slice(0, 4) + '년 ' + (+r.month.slice(5, 7)) + '월</h3>'
            + '<span class="mc-tags">' + (r.memo ? '<span class="mc-flag">진행중</span>' : '')
            + '<span class="mc-count">' + num(r.count) + '건</span></span></header>'
            + '<div class="mc-hero"><span>총 정산금액</span><strong>' + num(r.net) + '<em>원</em></strong></div>'
            + '<dl class="mc-grid">' + items + '</dl>'
            + '<button class="btn btn-ghost mc-btn" type="button" data-month="' + r.month + '">월별내역 보기'
            + '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
            + '</article>';
        }).join('');
      }

  function bindScrollCue(scroller, fade, note) {
    if (!scroller) return null;
    function upd() {
      var has = scroller.scrollWidth > scroller.clientWidth + 2;
      var more = scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft;
      if (fade) fade.hidden = !(has && more > 8);
      if (note) note.hidden = !has;
    }
    scroller.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    requestAnimationFrame(upd);
    return upd;
  }

  function bindTableCue() {
    state.scrollUpd = bindScrollCue($('#tblWrap'), $('#tblFade'), null);
  }

  function bindPage() {
    $('#yearSelect').addEventListener('change', function () {
      state.year = +this.value;
      renderPage();
      announce(state.year + '년 예약정산자료를 불러왔습니다.');
    });

    $('#fullToggle').addEventListener('click', function () {
      state.full = !state.full;
      this.setAttribute('aria-pressed', String(state.full));
      $('#fullToggleText').textContent = state.full ? '핵심 항목만 보기' : '전체 19개 항목 보기';
      $('#zeroWrap').hidden = !state.full;
      renderTables();
      announce(state.full ? '전체 19개 항목을 표시합니다.' : '핵심 항목만 표시합니다.');
    });

    $('#zeroToggle').addEventListener('change', function () {
      state.hideZero = this.checked;
      renderTables();
    });

    $('#exportSummary').addEventListener('click', exportSummary);
    bindTableCue();
  }

  function renderTables() {
    var s = yearStats(state.year);
    $('#tblWrap').innerHTML = tableHtml(s);
    $('#mcards').innerHTML = cardsHtml(s);
    if (state.scrollUpd) state.scrollUpd();
    var meta = $('#tbMeta');
    if (meta) meta.textContent = state.full ? '19개 항목 · 좌우로 밀어서 보기' : '12개월 · 합계 포함';
  }

  /* ─────────────── CSV ─────────────── */
  function csvCell(v) {
    var s = v == null ? '' : String(v);
    if (/[",\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function downloadCsv(name, rows) {
    var csv = '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = doc.createElement('a');
    a.href = url; a.download = name;
    doc.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function exportSummary() {
    var cols = COLUMNS;
    var head = cols.map(function (c) { return c.label + (c.kind === 'money' ? '(원)' : c.kind === 'count' ? '(건)' : ''); });
    var rows = [head];
    TQ.years[state.year].forEach(function (r) {
      rows.push(cols.map(function (c) { return c.key === 'label' ? r.label : r[c.key]; }));
    });
    var t = TQ.totals[state.year];
    rows.push(cols.map(function (c) { return c.key === 'label' ? '합계' : t[c.key]; }));
    downloadCsv('예약정산자료_' + TQ.camp.name + '_' + state.year + '년.csv', rows);
    toast(state.year + '년 예약정산자료를 CSV로 내려받았어요.');
  }

  /* ─────────────── 월별 상세 모달 ─────────────── */
  var DETAIL_COLS = [
    { key: 'no', label: 'No', kind: 'count', wide: false },
    { key: 'apply', label: '신청일', kind: 'date' },
    { key: 'bookNo', label: '예약번호', kind: 'code' },
    { key: 'stay', label: '예약일', kind: 'date' },
    { key: 'name', label: '예약자', kind: 'name' },
    { key: 'payType', label: '결제구분', kind: 'text' },
    { key: 'status', label: '상태', kind: 'status' },
    { key: 'channel', label: '경로', kind: 'text' },
    { key: 'book', label: '총예약금액', kind: 'money' },
    { key: 'coupon', label: '쿠폰', kind: 'money' },
    { key: 'point', label: '포인트', kind: 'money' },
    { key: 'pay', label: '결제금액', kind: 'money' },
    { key: 'fee', label: '수수료', kind: 'money' },
    { key: 'ded', label: '공제금액', kind: 'money' },
    { key: 'dedFee', label: '공제수수료', kind: 'money' },
    { key: 'net', label: '총정산금액', kind: 'money', strong: true },
    { key: 'settle', label: '정산일', kind: 'date' }
  ];

  function monthLabel(m) {
    return m.slice(0, 4) + '년 ' + (+m.slice(5, 7)) + '월';
  }

  function getRows(month) {
    if (!cache[month]) cache[month] = window.TQDetail.rows(month);
    return cache[month];
  }

  function openDetail(month, trigger) {
    state.month = month;
    state.lastFocus = trigger || doc.activeElement;
    state.filters = { status: 'all', pay: 'all', q: '' };
    state.visible = 150;
    state.rows = getRows(month);
    closePops();
    if (doc.body.classList.contains('drawer-open')) closeDrawer();

    var data = TQ.years[+month.slice(0, 4)].filter(function (m) { return m.month === month; })[0];
    var payTypes = ['신용카드', '업체계좌', '전자결제', '계좌이체', '무통장', '포인트', '쿠폰', '관리자'];
    var root = $('#sheetRoot');
    root.innerHTML = ''
      + '<div class="sheet" id="sheet">'
      + '<div class="sheet-backdrop" data-close="1"></div>'
      + '<section class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" aria-describedby="sheetDesc" tabindex="-1">'
      + '  <header class="sheet-head">'
      + '    <div class="sheet-head-txt">'
      + '      <p class="sheet-kicker">월별 정산 상세 내역</p>'
      + '      <h2 id="sheetTitle">' + monthLabel(month) + '</h2>'
      + '      <p class="sheet-desc" id="sheetDesc">' + TQ.camp.name + ' · ' + num(data.count) + '건 · 총 정산 ' + won(data.net)
      + (data.month === TQ.today.slice(0, 7) ? ' · 정산 진행중' : ' · 정산 완료') + '</p>'
      + '    </div>'
      + '    <button class="icon-btn sheet-close" type="button" data-close="1" aria-label="상세 내역 닫기">'
      + '      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
      + '    </button>'
      + '  </header>'
      + '  <div class="sheet-filters">'
      + '    <div class="seg" role="group" aria-label="정산 상태">'
      + '      <button type="button" class="seg-btn is-on" data-status="all" aria-pressed="true">전체</button>'
      + '      <button type="button" class="seg-btn" data-status="완료" aria-pressed="false">완료</button>'
      + '      <button type="button" class="seg-btn" data-status="취소" aria-pressed="false">취소</button>'
      + '    </div>'
      + '    <div class="inline-field">'
      + '      <label for="dtPay">결제구분</label>'
      + '      <div class="select-wrap select-sm">'
      + '        <select id="dtPay"><option value="all">전체</option>'
      + payTypes.map(function (p) { return '<option value="' + p + '">' + p + '</option>'; }).join('')
      + '        </select>'
      + '        <svg class="sel-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
      + '      </div>'
      + '    </div>'
      + '    <div class="search-field">'
      + '      <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
      + '      <input id="dtSearch" type="search" placeholder="예약자 · 예약번호 검색" autocomplete="off" aria-label="예약자 또는 예약번호 검색" />'
      + '    </div>'
      + '    <button class="btn btn-quiet" id="dtReset" type="button" data-reset="1">초기화</button>'
      + '    <span class="scroll-note" id="dtScrollNote" hidden>↔ 표를 좌우로 밀어보세요</span>'
      + '  </div>'
      + '  <div class="sheet-chips" id="dtChips" hidden></div>'
      + '  <div class="sr-only" id="dtLive" role="status" aria-live="polite"></div>'
      + '  <div class="sheet-body" id="sheetBody"></div>'
      + '  <footer class="sheet-foot">'
      + '    <div class="foot-stats" id="dtStats"></div>'
      + '    <div class="foot-actions">'
      + '      <button class="btn btn-ghost" type="button" data-close="1">닫기</button>'
      + '      <button class="btn btn-primary" id="dtCsv" type="button">' + svgDownload() + 'CSV 다운로드</button>'
      + '    </div>'
      + '  </footer>'
      + '</section></div>';

    doc.body.classList.add('sheet-open');
    applyFilters();

    var panel = $('.sheet-panel');
    requestAnimationFrame(function () { panel.classList.add('is-in'); });
    setTimeout(function () {
      var focusTarget = $('.sheet-close', panel);
      if (focusTarget) focusTarget.focus();
    }, 30);

    root.addEventListener('click', sheetClick);
    doc.addEventListener('keydown', sheetKey);
  }

  function sheetClick(e) {
    if (e.target.closest('[data-close]')) { closeDetail(); return; }
    var seg = e.target.closest('.seg-btn');
    if (seg) { state.filters.status = seg.dataset.status; state.visible = 150; applyFilters(); return; }
    var chipX = e.target.closest('[data-chip]');
    if (chipX) {
      var k = chipX.dataset.chip;
      if (k === 'allReset') { resetFilters(); return; }
      if (k === 'q') { $('#dtSearch').value = ''; }
      state.filters[k] = (k === 'q') ? '' : 'all';
      state.visible = 150;
      syncFilterUI();
      applyFilters();
      return;
    }
    if (e.target.closest('[data-reset]')) { resetFilters(); return; }
    if (e.target.closest('#dtCsv')) { exportDetail(); return; }
    if (e.target.closest('#dtMore')) {
      var sb = $('#sheetBody');
      var keep = sb ? sb.scrollTop : 0;
      state.visible += 150;
      renderBody();
      if (sb) sb.scrollTop = keep;
      return;
    }
  }

  function sheetKey(e) {
    if (!state.month) return;
    if (e.key === 'Escape') { e.preventDefault(); closeDetail(); return; }
    if (e.key === 'Tab') {
      var panel = $('.sheet-panel');
      if (!panel) return;
      var f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', panel)
        .filter(function (n) { return !n.disabled && n.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  function closeDetail() {
    var root = $('#sheetRoot');
    var panel = $('.sheet-panel');
    doc.removeEventListener('keydown', sheetKey);
    root.removeEventListener('click', sheetClick);
    doc.body.classList.remove('sheet-open');
    if (panel) {
      panel.classList.remove('is-in');
      setTimeout(function () { root.innerHTML = ''; }, 180);
    } else { root.innerHTML = ''; }
    state.month = null;
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
    state.lastFocus = null;
  }

  function syncFilterUI() {
    $$('.seg-btn').forEach(function (b) {
      var on = b.dataset.status === state.filters.status;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    var pay = $('#dtPay'); if (pay) pay.value = state.filters.pay;
    var q = $('#dtSearch'); if (q && q.value !== state.filters.q) q.value = state.filters.q;
  }

  function resetFilters() {
    state.filters = { status: 'all', pay: 'all', q: '' };
    state.visible = 150;
    syncFilterUI();
    applyFilters();
    announce('필터를 초기화했습니다.');
  }

  function applyFilters() {
    var f = state.filters;
    var q = f.q.trim().toLowerCase();
    state.filtered = state.rows.filter(function (r) {
      if (f.status !== 'all' && r.status !== f.status) return false;
      if (f.pay !== 'all' && r.payType !== f.pay) return false;
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.bookNo.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    state.visible = Math.max(150, Math.min(state.visible, state.filtered.length));
    renderBody();
    renderChips();
    renderStats();
  }

  function renderChips() {
    var f = state.filters;
    var chips = [];
    if (f.status !== 'all') chips.push(['status', '상태: ' + f.status]);
    if (f.pay !== 'all') chips.push(['pay', '결제구분: ' + f.pay]);
    if (f.q.trim()) chips.push(['q', '검색: ' + f.q.trim()]);
    var box = $('#dtChips');
    if (!chips.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<span class="chips-label">선택한 조건</span>'
      + chips.map(function (c) {
        return '<button class="chip" type="button" data-chip="' + c[0] + '" aria-label="' + c[1] + ' 조건 해제">'
          + '<span>' + c[1] + '</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 5l6 6M11 5l-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>';
      }).join('')
      + '<button class="chip-reset" type="button" data-chip="allReset" id="dtResetInline">전체 해제</button>';
  }

  function renderStats() {
    var rows = state.filtered;
    var agg = window.TQDetail.aggregate(rows);
    var tax = Math.round((agg.fee + agg.dedFee) * 1.1);
    var live = $('#dtLive');
    if (live) live.textContent = '조건에 맞는 내역 ' + rows.length + '건, 결제금액 합계 ' + won(agg.pay);
    $('#dtStats').innerHTML = ''
      + '<div class="fs-item"><span>조회 건수</span><strong>' + num(rows.length) + '건</strong></div>'
      + '<div class="fs-item"><span>결제금액 합계</span><strong>' + won(agg.pay) + '</strong></div>'
      + '<div class="fs-item"><span>수수료 합계</span><strong>' + won(agg.fee) + '</strong></div>'
      + '<div class="fs-item"><span>총 정산금액</span><strong class="fs-strong">' + won(agg.net) + '</strong></div>'
      + '<div class="fs-item fs-tax"><span>세금계산서 발행금액 <button class="hint-btn" type="button" aria-label="수수료와 공제수수료에 부가세 10%를 더한 금액입니다" title="수수료 + 공제수수료에 부가세 10%를 더한 금액">i</button></span>'
      + '<strong>' + won(tax) + '</strong><em>부가세 포함</em></div>';
  }

  function renderBody() {
    var body = $('#sheetBody');
    var rows = state.filtered;
    var show = rows.slice(0, state.visible);
    var agg = window.TQDetail.aggregate(rows);
    var html;

    if (!rows.length) {
      body.innerHTML = ''
        + '<div class="empty">'
        + '  <div class="empty-ico" aria-hidden="true">'
        + '    <svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"/><path d="M18 24h12M24 18v12" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".5"/><path d="M31 31l6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
        + '  </div>'
        + '  <h3>조건에 맞는 내역이 없어요</h3>'
        + '  <p>검색어를 줄이거나 필터를 초기화해 다시 확인해 보세요.</p>'
        + '  <button class="btn btn-primary" type="button" data-reset="1">필터 초기화</button>'
        + '</div>';
      return;
    }

    var head = DETAIL_COLS.map(function (c) {
      var cls = c.kind === 'money' || c.kind === 'count' ? 'th-num' : '';
      var unit = c.kind === 'money' ? '<span class="th-unit">원</span>' : '';
      return '<th scope="col" class="' + cls + (c.strong ? ' th-strong' : '') + '">' + c.label + unit + '</th>';
    }).join('');

    var bodyRows = show.map(function (r) {
      return '<tr>'
        + '<td class="td-num">' + r.no + '</td>'
        + '<td class="td-date">' + r.apply + '</td>'
        + '<td class="td-code">' + r.bookNo + '</td>'
        + '<td class="td-date">' + r.stay + '</td>'
        + '<td class="td-name">' + r.name + '</td>'
        + '<td>' + r.payType + '</td>'
        + '<td>' + statusBadge(r.status) + '</td>'
        + '<td class="td-channel">' + r.channel + '</td>'
        + '<td class="td-num">' + num(r.book) + '</td>'
        + '<td class="td-num' + (r.coupon ? '' : ' is-zero') + '">' + num(r.coupon) + '</td>'
        + '<td class="td-num' + (r.point ? '' : ' is-zero') + '">' + num(r.point) + '</td>'
        + '<td class="td-num">' + num(r.pay) + '</td>'
        + '<td class="td-num">' + num(r.fee) + '</td>'
        + '<td class="td-num' + (r.ded ? '' : ' is-zero') + '">' + num(r.ded) + '</td>'
        + '<td class="td-num' + (r.dedFee ? '' : ' is-zero') + '">' + num(r.dedFee) + '</td>'
        + '<td class="td-num td-strong">' + num(r.net) + '</td>'
        + '<td class="td-date' + (r.settle === '정산예정' ? ' is-pending' : '') + '">' + r.settle + '</td>'
        + '</tr>';
    }).join('');

    html = '<div class="tbl-scroll tbl-scroll--detail" tabindex="0" role="region" aria-label="건별 예약 내역 표 — 좌우로 스크롤할 수 있습니다">'
      + '<table class="dtable dtable--detail">'
      + '<caption class="sr-only">' + monthLabel(state.month) + ' 건별 정산 내역 ' + num(rows.length) + '건</caption>'
      + '<thead><tr>' + head + '</tr></thead>'
      + '<tbody>' + bodyRows + '</tbody>'
      + '</table></div>';

    if (rows.length > state.visible) {
      html += '<div class="more-row"><button class="btn btn-ghost" type="button" id="dtMore">'
        + num(Math.min(150, rows.length - state.visible)) + '건 더 보기 (남은 ' + num(rows.length - state.visible) + '건)</button></div>';
    }

    body.innerHTML = html;
    body.scrollTop = 0;

    var sc = $('.tbl-scroll', body);
    bindScrollCue(sc, null, $('#dtScrollNote'));
  }

  function statusBadge(s) {
    var done = s === '완료';
    var ico = done
      ? '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.2 8.2l1.9 1.9 3.7-3.9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    return '<span class="badge ' + (done ? 'badge--done' : 'badge--cancel') + '">' + ico + s + '</span>';
  }

  function exportDetail() {
    if (!state.filtered.length) { toast('내려받을 내역이 없어요. 필터를 확인해 주세요.'); return; }
    var head = DETAIL_COLS.map(function (c) {
      return c.label + (c.kind === 'money' ? '(원)' : '');
    });
    var rows = [head];
    state.filtered.forEach(function (r) {
      rows.push(DETAIL_COLS.map(function (c) { return r[c.key]; }));
    });
    downloadCsv('예약정산내역_' + TQ.camp.name + '_' + state.month + '.csv', rows);
    toast(num(state.filtered.length) + '건의 정산 내역을 CSV로 내려받았어요.');
  }

  /* ─────────────── 초기화 ─────────────── */
  function init() {
    renderSidebar();
    bindSidebar();
    bindPops();
    bindDemoLinks();
    renderPage();

    // 검색 입력은 이벤트 위임으로 처리
    doc.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'dtSearch') {
        state.filters.q = e.target.value;
        state.visible = 150;
        clearTimeout(init._t);
        init._t = setTimeout(function () { applyFilters(); }, 120);
      }
    });
    doc.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'dtPay') {
        state.filters.pay = e.target.value;
        state.visible = 150;
        applyFilters();
      }
    });
    doc.addEventListener('click', function (e) {
      var b = e.target.closest('[data-month]');
      if (b) { openDetail(b.dataset.month, b); }
    });

    // 데스크톱 폭으로 돌아오면 서랍 닫기
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1024) closeDrawer();
    });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
