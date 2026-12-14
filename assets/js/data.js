/* 땡큐캠핑 파트너센터 — 예약정산자료 데모 데이터
   자라섬캠핑장(campseq=1) 기준. 금액 단위: 원
   정산식: 총정산금액 = 결제금액 + 땡큐쿠폰 + 포인트결제 - 수수료(결제+이용) - 공제수수료 + 공제금액 */
(function () {
  'use strict';

  var M2026 = [
    { month: '2026-01', count: 592,  book: 63875000,  coupon: 68000,  point: 41000,  pay: 41879600,  fee: 1998549, ded: 647250,  dedFee: 30736, net: 40606565 },
    { month: '2026-02', count: 565,  book: 64510000,  coupon: 35000,  point: 76000,  pay: 43846800,  fee: 2078954, ded: 540000,  dedFee: 26070, net: 42392776 },
    { month: '2026-03', count: 723,  book: 68020000,  coupon: 78000,  point: 66000,  pay: 47692600,  fee: 2280870, ded: 478050,  dedFee: 22347, net: 46011433 },
    { month: '2026-04', count: 1256, book: 108140000, coupon: 250000, point: 108000, pay: 78894200,  fee: 3771710, ded: 709400,  dedFee: 33686, net: 76156204 },
    { month: '2026-05', count: 1306, book: 116115000, coupon: 160000, point: 52000,  pay: 79341100,  fee: 3801228, ded: 1069400, dedFee: 51400, net: 76769872 },
    { month: '2026-06', count: 1360, book: 115050000, coupon: 133000, point: 100000, pay: 78983600,  fee: 3758398, ded: 1248600, dedFee: 59367, net: 76647435 },
    { month: '2026-07', count: 1048, book: 106885000, coupon: 124000, point: 126000, pay: 69222300,  fee: 3307020, ded: 1181800, dedFee: 56128, net: 67290952 },
    { month: '2026-08', count: 954,  book: 131825000, coupon: 200000, point: 69000,  pay: 89627000,  fee: 4280642, ded: 879400,  dedFee: 41090, net: 86453668 },
    { month: '2026-09', count: 1324, book: 113390000, coupon: 123000, point: 156000, pay: 78063200,  fee: 3745174, ded: 1041500, dedFee: 50301, net: 75588225 },
    { month: '2026-10', count: 1303, book: 118965000, coupon: 179000, point: 53000,  pay: 87981900,  fee: 4208876, ded: 901400,  dedFee: 43787, net: 84862637 },
    { month: '2026-11', count: 1133, book: 99015000,  coupon: 121000, point: 145000, pay: 67265900,  fee: 3210743, ded: 1202850, dedFee: 57456, net: 65466551 },
    { month: '2026-12', count: 117,  book: 11675000,  coupon: 8000,   point: 2000,   pay: 7411100,   fee: 349505,  ded: 107900,  dedFee: 5288,  net: 7174207 }
  ];

  var M2025 = [
    { month: '2025-01', count: 504,  book: 54360000,  coupon: 58000,  point: 35000,  pay: 35639000, fee: 1700752, ded: 551000,  dedFee: 26156, net: 34556092 },
    { month: '2025-02', count: 489,  book: 55810000,  coupon: 30000,  point: 66000,  pay: 37932000, fee: 1798487, ded: 467000,  dedFee: 22553, net: 36673960 },
    { month: '2025-03', count: 639,  book: 60100000,  coupon: 69000,  point: 58000,  pay: 42139000, fee: 2015260, ded: 422000,  dedFee: 19745, net: 40652995 },
    { month: '2025-04', count: 1135, book: 97740000,  coupon: 226000, point: 98000,  pay: 71304000, fee: 3408857, ded: 641000,  dedFee: 30445, net: 68829698 },
    { month: '2025-05', count: 1220, book: 108480000, coupon: 149000, point: 49000,  pay: 74124000, fee: 3551284, ded: 999000,  dedFee: 48020, net: 71721696 },
    { month: '2025-06', count: 1259, book: 106500000, coupon: 123000, point: 93000,  pay: 73116000, fee: 3479203, ded: 1156000, dedFee: 54957, net: 70953840 },
    { month: '2025-07', count: 967,  book: 98590000,  coupon: 114000, point: 116000, pay: 63848000, fee: 3050291, ded: 1090000, dedFee: 51771, net: 62065938 },
    { month: '2025-08', count: 863,  book: 119210000, coupon: 181000, point: 62000,  pay: 81052000, fee: 3871095, ded: 795000,  dedFee: 37159, net: 78181746 },
    { month: '2025-09', count: 1214, book: 104010000, coupon: 113000, point: 143000, pay: 71603000, fee: 3435224, ded: 955000,  dedFee: 46138, net: 69332638 },
    { month: '2025-10', count: 1155, book: 105410000, coupon: 159000, point: 47000,  pay: 77957000, fee: 3729306, ded: 799000,  dedFee: 38798, net: 75193896 },
    { month: '2025-11', count: 979,  book: 85520000,  coupon: 105000, point: 125000, pay: 58097000, fee: 2773107, ded: 1039000, dedFee: 49625, net: 56543268 },
    { month: '2025-12', count: 98,   book: 9810000,   coupon: 7000,   point: 2000,   pay: 6227000,  fee: 293647,  ded: 91000,   dedFee: 4443,  net: 6028910 }
  ];

  /* 연도별 파생값(정산금액·청구금액 등)을 채워 넣는다 */
  function decorate(list) {
    list.forEach(function (r) {
      r.label = r.month.slice(0, 4) + '.' + r.month.slice(5, 7);
      r.settle = r.pay - r.fee;            /* 정산금액 = 결제금액 - 수수료 */
      r.adjSettle = 0;                      /* 변경정산금액 */
      r.rental = 0;                         /* 렌탈비용 */
      r.partnerCoupon = 0;                  /* 제휴쿠폰 */
      r.vendorCoupon = 0;                   /* 업체쿠폰 */
      r.refundFee = 0;                      /* 환원수수료 */
      r.monthFee = 0;                       /* 월이용수수료 */
      r.bill = r.fee + r.dedFee;            /* 청구금액 = 수수료 + 공제수수료 */
      r.memo = r.month === '2026-12' ? '정산 진행중' : '';
    });
    return list;
  }

  function total(list) {
    var keys = ['count', 'book', 'coupon', 'partnerCoupon', 'vendorCoupon', 'point', 'pay', 'fee',
      'settle', 'adjSettle', 'rental', 'ded', 'dedFee', 'refundFee', 'monthFee', 'bill', 'net'];
    var t = { month: '합계', label: '합계', memo: '' };
    keys.forEach(function (k) {
      t[k] = list.reduce(function (a, r) { return a + r[k]; }, 0);
    });
    return t;
  }

  var years = { 2026: decorate(M2026), 2025: decorate(M2025) };

  window.TQ = {
    camp: { name: '자라섬캠핑장', seq: 1 },
    user: { name: '김지은', role: '캠핑장 관리자' },
    /* 오늘 날짜(데모 기준) — 정산예정 판정에 사용 */
    today: '2026-12-14',
    years: years,
    totals: { 2026: total(years[2026]), 2025: total(years[2025]) },
    yearsDesc: [2026, 2025]
  };
})();
