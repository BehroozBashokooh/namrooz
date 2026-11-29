/* چرخ سال — یک صفحهٔ اسطرلاب‌مانند که کل سال را یک‌جا نشان می‌دهد.
   حلقهٔ بیرونی ماه‌هاست، حلقهٔ درونی ۳۶۵ روز؛ هرجا نام روز با نام ماه یکی
   شود، خاری زرین بیرون می‌زند. جشن‌ها همین‌جا دیده می‌شوند، نه در یک فهرست. */
(function (global) {
  'use strict';
  var J = global.Jalali, D = global.Data, C = global.Cal;

  var VB = 980, CX = 490, CY = 490;
  var R = {
    label: 374, dot: 352,
    monthOut: 340, monthIn: 300, monthText: 320,
    tickOut: 292, tickIn: 270, tickFeast: 262,
    gahanOut: 254, gahanIn: 244,
    seasonOut: 240, seasonIn: 226,
    hand: 296
  };
  var NS = 'http://www.w3.org/2000/svg';
  var state = { jy: null, mode: null, len: 365 };

  function n2(v) { return Math.round(v * 100) / 100; }
  function pol(r, deg) {
    var a = (deg - 90) * Math.PI / 180;
    return [n2(CX + r * Math.cos(a)), n2(CY + r * Math.sin(a))];
  }
  function sector(r1, r2, a1, a2) {
    var p1 = pol(r2, a1), p2 = pol(r2, a2), p3 = pol(r1, a2), p4 = pol(r1, a1);
    var big = (a2 - a1) > 180 ? 1 : 0;
    return 'M' + p1 + 'A' + r2 + ',' + r2 + ' 0 ' + big + ' 1 ' + p2 +
           'L' + p3 + 'A' + r1 + ',' + r1 + ' 0 ' + big + ' 0 ' + p4 + 'Z';
  }
  function el(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function angA(doy) { return (doy - 1) / state.len * 360; }
  function angB(doy) { return doy / state.len * 360; }
  function angMid(doy) { return (doy - 0.5) / state.len * 360; }

  function build(svg, jy, mode) {
    state.jy = jy; state.mode = mode; state.len = J.yearLen(jy);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox', '0 0 ' + VB + ' ' + VB);

    var defs = el('defs');
    var pat = el('pattern', { id: 'girih', width: 46, height: 46, patternUnits: 'userSpaceOnUse' });
    pat.appendChild(el('path', {
      d: 'M23 5 L27 19 L41 23 L27 27 L23 41 L19 27 L5 23 L19 19 Z',
      fill: 'none', stroke: 'currentColor', 'stroke-width': 0.6, opacity: 0.5
    }));
    defs.appendChild(pat);
    svg.appendChild(defs);

    svg.appendChild(el('circle', { cx: CX, cy: CY, r: 468, class: 'w-plate' }));
    svg.appendChild(el('circle', { cx: CX, cy: CY, r: 222, class: 'w-disc' }));
    svg.appendChild(el('circle', { cx: CX, cy: CY, r: 222, class: 'w-girih', fill: 'url(#girih)' }));

    /* فصل‌ها */
    var seasonStart = 1;
    D.SEASONS.forEach(function (S, si) {
      var days = 0;
      S.m.forEach(function (m) { days += J.monthLen(jy, m); });
      var a1 = angA(seasonStart), a2 = angB(seasonStart + days - 1);
      svg.appendChild(el('path', { d: sector(R.seasonIn, R.seasonOut, a1, a2), class: 'w-season s' + si }));
      var p = pol((R.seasonIn + R.seasonOut) / 2, (a1 + a2) / 2);
      svg.appendChild(el('text', {
        x: p[0], y: p[1], class: 'w-season-label', 'text-anchor': 'middle', 'dominant-baseline': 'central'
      }, S.n));
      seasonStart += days;
    });

    /* گاهنبارها */
    D.GAHANBAR.forEach(function (G) {
      svg.appendChild(el('path', {
        d: sector(R.gahanIn, R.gahanOut, angA(G.a), angB(Math.min(G.b, state.len))),
        class: 'w-gahan'
      }));
    });

    /* روزها */
    var feasts = [];
    var gTicks = el('g', { class: 'w-ticks' });
    for (var doy = 1; doy <= state.len; doy++) {
      var dt = J.fromDoy(jy, doy);
      var f = C.festivals(jy, dt.jm, dt.jd, mode);
      var isJashn = f.some(function (x) { return x.k === 'jashn'; });
      var a = angMid(doy);
      var p1 = pol(isJashn ? R.tickFeast : R.tickIn, a), p2 = pol(R.tickOut, a);
      gTicks.appendChild(el('line', {
        x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1],
        class: 'w-tick' + (isJashn ? ' jashn' : (doy % 5 === 0 ? ' fifth' : ''))
      }));
      if (isJashn) {
        var jf = f.filter(function (x) { return x.k === 'jashn'; })[0];
        feasts.push({ doy: doy, a: a, n: jf.s || jf.n });
      }
    }
    svg.appendChild(gTicks);

    /* ماه‌ها */
    C.monthSpans(jy, mode).forEach(function (S, i) {
      var a1 = angA(S.a), a2 = angB(Math.min(S.b, state.len));
      svg.appendChild(el('path', {
        d: sector(R.monthIn, R.monthOut, a1, a2),
        class: 'w-month' + (i % 2 ? ' alt' : '') + (S.idx === 0 ? ' panje' : '')
      }));
      var p = pol(R.monthText, (a1 + a2) / 2);
      svg.appendChild(el('text', {
        x: p[0], y: p[1], class: 'w-month-label', 'text-anchor': 'middle', 'dominant-baseline': 'central'
      }, S.label));
    });

    /* نام جشن‌ها بیرون از حلقه — آنجا که دو جشن نزدیک‌اند، یکی‌درمیان بیرون‌تر */
    var lastA = -99, step = 0;
    feasts.forEach(function (F) {
      var dp = pol(R.dot, F.a);
      svg.appendChild(el('circle', { cx: dp[0], cy: dp[1], r: 4.5, class: 'w-feast-dot' }));
      step = (F.a - lastA < 9) ? (step ? 0 : 1) : 0;
      lastA = F.a;
      var lr = R.label + step * 32;
      if (step) {
        var q1 = pol(R.dot + 6, F.a), q2 = pol(lr - 8, F.a);
        svg.appendChild(el('line', { x1: q1[0], y1: q1[1], x2: q2[0], y2: q2[1], class: 'w-leader' }));
      }
      var lp = pol(lr, F.a);
      var right = Math.sin((F.a - 90) * Math.PI / 180) >= 0;
      svg.appendChild(el('text', {
        x: lp[0], y: lp[1], class: 'w-feast-label',
        'text-anchor': right ? 'start' : 'end', 'dominant-baseline': 'central'
      }, F.n));
    });

    /* عقربهٔ امروز */
    var t = J.today();
    if (t.jy === jy) {
      var ta = angMid(J.doyOf(jy, t.jm, t.jd)), tp = pol(R.hand, ta);
      svg.appendChild(el('line', { x1: CX, y1: CY, x2: tp[0], y2: tp[1], class: 'w-hand' }));
      svg.appendChild(el('circle', { cx: tp[0], cy: tp[1], r: 7, class: 'w-hand-dot' }));
    }
    svg.appendChild(el('circle', { cx: CX, cy: CY, r: 6, class: 'w-hub-dot' }));

    svg.appendChild(el('path', { d: '', class: 'w-hover', id: 'w-hover' }));
    svg.appendChild(el('path', { d: '', class: 'w-sel', id: 'w-sel' }));
    svg.appendChild(el('circle', { cx: CX, cy: CY, r: R.monthOut, class: 'w-hit', id: 'w-hit' }));
  }

  function mark(svg, which, doy) {
    var p = svg.querySelector(which === 'sel' ? '#w-sel' : '#w-hover');
    if (!p) return;
    if (!doy) { p.setAttribute('d', ''); return; }
    p.setAttribute('d', sector(R.tickFeast - 6, R.monthOut, angA(doy), angB(doy)));
  }

  /* کدام روز زیر نشانگر است؟ */
  function doyAt(svg, clientX, clientY) {
    var b = svg.getBoundingClientRect();
    if (!b.width) return null;
    var x = (clientX - b.left) / b.width * VB - CX;
    var y = (clientY - b.top) / b.height * VB - CY;
    var r = Math.sqrt(x * x + y * y);
    if (r < R.seasonOut || r > R.monthOut + 6) return null;
    var a = Math.atan2(y, x) * 180 / Math.PI + 90;
    while (a < 0) a += 360;
    while (a >= 360) a -= 360;
    return Math.min(state.len, Math.floor(a / 360 * state.len) + 1);
  }

  global.Wheel = { build: build, mark: mark, doyAt: doyAt };
}(window));
