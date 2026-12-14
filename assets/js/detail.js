/* 월별 정산 상세 내역 — 건별 예약 데이터 생성기
   고정 시드 PRNG로 같은 달은 항상 같은 내역이 나오고,
   합계는 예약정산자료 월별 금액과 정확히 일치한다. */
(function () {
  'use strict';

  var NAMES = [
    '김민준', '이서연', '박도윤', '최지우', '정하은', '강시우', '조수아', '윤예준', '장유진', '임지호',
    '한서윤', '오민서', '서지민', '신준서', '권하준', '황은우', '안지안', '송다은', '전유준', '홍서진',
    '문채원', '양지아', '손은서', '배준영', '백서현', '허민재', '유가온', '남도현', '심예린', '노아름',
    '하준혁', '곽민지', '성지훈', '차예은', '주원석', '우지안', '구본재', '민하람', '탁수진', '표정우',
    '김서준', '이하윤', '박지훈', '최은채', '정다온', '강예서', '조瑞', '윤태오', '장소율', '임가람'
  ];
  /* '조瑞' 오타 방지 */
  NAMES[46] = '조하율';

  var PAY_TYPES = [
    ['신용카드', 46], ['업체계좌', 16], ['전자결제', 10], ['계좌이체', 9],
    ['무통장', 8], ['포인트', 4], ['쿠폰', 3], ['관리자', 4]
  ];
  var CHANNELS = [
    ['땡큐캠핑', 41], ['자체예약', 22], ['네이버', 16], ['카카오', 6],
    ['캠핑지도', 5], ['여기어때', 4], ['기타', 6]
  ];

  function seedOf(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(list, rand) {
    var total = 0, i;
    for (i = 0; i < list.length; i++) total += list[i][1];
    var x = rand() * total;
    for (i = 0; i < list.length; i++) { x -= list[i][1]; if (x <= 0) return list[i][0]; }
    return list[list.length - 1][0];
  }

  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }
  function daysIn(y, m) { return new Date(y, m, 0).getDate(); }
  function fmtDate(d) {
    return d.getFullYear() + '.' + pad(d.getMonth() + 1, 2) + '.' + pad(d.getDate(), 2);
  }
  function addDays(base, n) {
    var d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    d.setDate(d.getDate() + n); return d;
  }
  /* 신청일 다음 주 수요일(주간 정산일) */
  function settleDateOf(apply) {
    var d = addDays(apply, 7);
    var gap = (3 - d.getDay() + 7) % 7;   /* 3 = 수요일 */
    return addDays(d, gap === 0 ? 7 : gap);
  }

  /* 정수 배열을 비율대로 target에 정확히 맞춘다 */
  function scaleTo(target, vals, unit) {
    unit = unit || 1;
    var i, sum = 0, n = vals.length;
    var work = vals.map(function (v) { return v / unit; });
    for (i = 0; i < n; i++) sum += work[i];
    if (sum <= 0) { sum = n; work = work.map(function () { return 1; }); }
    var t = target / unit;
    var out = work.map(function (v) { return Math.round(v * t / sum); });
    var s = 0; for (i = 0; i < n; i++) s += out[i];
    var diff = Math.round(t) - s;
    if (diff !== 0) {
      /* 큰 값부터 1씩 보정 */
      var idx = out.map(function (v, j) { return [v, j]; }).sort(function (a, b) { return b[0] - a[0]; });
      var k = 0;
      while (diff !== 0) {
        var j = idx[k % n][1];
        if (diff > 0) { out[j] += 1; diff -= 1; }
        else if (out[j] > 0) { out[j] -= 1; diff += 1; }
        k++;
        if (k > n * 4) break;
      }
    }
    return out.map(function (v) { return v * unit; });
  }

  function rowsFor(month) {
    var year = +month.slice(0, 4), mon = +month.slice(5, 7);
    var data = (window.TQ.years[year] || []).filter(function (m) { return m.month === month; })[0];
    if (!data) return [];
    var rand = rng(seedOf(month));
    var n = data.count;
    var dim = daysIn(year, mon);
    var base = new Date(year, mon - 1, 1);

    var rows = [];
    for (var i = 0; i < n; i++) {
      var nights = 1 + Math.floor(rand() * 3);
      var rawBook = Math.round(nights * (38000 + rand() * 92000) / 1000);
      rows.push({
        no: 0,
        applyD: addDays(base, Math.floor(rand() * dim)),
        stayOffset: 2 + Math.floor(rand() * 34),
        nights: nights,
        name: NAMES[Math.floor(rand() * NAMES.length)],
        payType: pick(PAY_TYPES, rand),
        channel: pick(CHANNELS, rand),
        cancelled: false,
        rawBook: rawBook,
        rawPay: 0, rawFee: 0, rawDed: 0, rawDedFee: 0,
        wCoupon: Math.pow(rand(), 3) * 10,
        wPoint: Math.pow(rand(), 3) * 10,
        book: 0, coupon: 0, point: 0, pay: 0, fee: 0, ded: 0, dedFee: 0, net: 0
      });
    }

    /* 취소 건: 약 20% (건수는 유지) */
    var cancelCount = Math.max(1, Math.round(n * 0.2));
    var shuffled = rows.map(function (r, idx) { return [rand(), idx]; })
      .sort(function (a, b) { return a[0] - b[0]; }).slice(0, cancelCount);
    shuffled.forEach(function (p) { rows[p[1]].cancelled = true; });

    var done = rows.filter(function (r) { return !r.cancelled; });
    if (!done.length) { rows[0].cancelled = false; done = [rows[0]]; }

    /* 총예약금액 — 전체 건에 배분 */
    var bookParts = scaleTo(data.book / 1000, rows.map(function (r) { return r.rawBook; }), 1);
    rows.forEach(function (r, idx) { r.book = bookParts[idx] * 1000; });

    /* 결제금액 — 완료 건에 배분 */
    done.forEach(function (r) {
      r.rawPay = r.book * (0.55 + rand() * 0.25) / 100;
      r.rawFee = r.rawPay * (0.0455 + rand() * 0.005);
    });
    var payParts = scaleTo(data.pay, done.map(function (r) { return r.rawPay; }), 100);
    done.forEach(function (r, idx) { r.pay = payParts[idx]; });

    var feeParts = scaleTo(data.fee, done.map(function (r) { return r.rawFee; }), 1);
    done.forEach(function (r, idx) { r.fee = Math.min(feeParts[idx], r.pay); });

    /* 공제금액 — 일부 완료 건(현장결제·시설이용 등) */
    done.forEach(function (r) {
      r.rawDed = rand() < 0.55 ? Math.round(r.pay * (0.01 + rand() * 0.05) / 50) : 0;
    });
    var dedRows = done.filter(function (r) { return r.rawDed > 0; });
    if (!dedRows.length) { done[0].rawDed = 1; dedRows = [done[0]]; }
    var dedParts = scaleTo(data.ded, dedRows.map(function (r) { return r.rawDed; }), 50);
    dedRows.forEach(function (r, idx) { r.ded = dedParts[idx]; r.rawDedFee = r.ded * 0.0478; });

    var feeRows = done.filter(function (r) { return r.rawDedFee > 0; });
    var dedFeeParts = feeParts.length ? scaleTo(data.dedFee, feeRows.map(function (r) { return r.rawDedFee; }), 1) : [];
    feeRows.forEach(function (r, idx) { r.dedFee = dedFeeParts[idx]; });

    /* 쿠폰·포인트 — 완료 건 일부에 소액 분산 */
    var couponParts = scaleTo(data.coupon / 1000, done.map(function (r) { return r.wCoupon; }), 1);
    var pointParts = scaleTo(data.point / 1000, done.map(function (r) { return r.wPoint; }), 1);
    done.forEach(function (r, idx) { r.coupon = couponParts[idx] * 1000; r.point = pointParts[idx] * 1000; });

    /* 건별 총정산금액 = 결제 + 쿠폰 + 포인트 - 수수료 - 공제수수료 + 공제 */
    rows.forEach(function (r) {
      r.net = r.pay + r.coupon + r.point - r.fee - r.dedFee + r.ded;
    });

    /* 일자·번호·정산일 */
    var today = new Date(window.TQ.today.replace(/\./g, '-'));
    rows.forEach(function (r, idx) {
      r.apply = fmtDate(r.applyD);
      r.stay = fmtDate(addDays(r.applyD, r.stayOffset));
      r.bookNo = 'TQ' + String(year).slice(2) + pad(mon, 2) + '-' + pad(idx + 1, 4);
      r.status = r.cancelled ? '취소' : '완료';
      if (r.cancelled) r.settle = '—';
      else {
        var sd = settleDateOf(r.applyD);
        r.settle = sd > today ? '정산예정' : fmtDate(sd);
      }
      r.no = idx + 1;
    });

    rows.sort(function (a, b) {
      return a.apply < b.apply ? 1 : a.apply > b.apply ? -1 : a.no - b.no;
    });
    rows.forEach(function (r, idx) { r.no = idx + 1; });
    return rows;
  }

  function aggregate(rows) {
    var keys = ['book', 'coupon', 'point', 'pay', 'fee', 'ded', 'dedFee', 'net'];
    var t = { count: rows.length };
    keys.forEach(function (k) { t[k] = rows.reduce(function (a, r) { return a + r[k]; }, 0); });
    return t;
  }

  window.TQDetail = { rows: rowsFor, aggregate: aggregate };
})();
