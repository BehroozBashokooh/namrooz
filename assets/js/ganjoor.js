/* جست‌وجو در گنجور.
   api.ganjoor.net سربرگ CORS باز می‌فرستد، پس این صفحهٔ ایستا می‌تواند
   یک‌راست از مرورگر بپرسد؛ واسطه‌ای در میان نیست و چیزی از کاربر نمی‌رود. */
(function (global) {
  'use strict';
  var API = 'https://api.ganjoor.net/api/ganjoor/poems/search';
  var SITE = 'https://ganjoor.net';
  var cache = {};

  function lines(txt) {
    return String(txt || '').replace(/\r/g, '').split('\n')
      .map(function (l) { return l.trim(); })
      .filter(function (l) { return l.length > 0; });
  }
  /* بیتی که واژه در آن آمده: مصراع یافته‌شده و جفتش */
  function couplet(poem, term) {
    var ls = lines(poem.plainText);
    var ttl = String(poem.title || '').trim();
    if (ls.length && ttl && (ls[0] === ttl || ttl.indexOf(ls[0]) !== -1)) ls = ls.slice(1);
    if (!ls.length) return null;
    var needle = String(term).trim();
    var words = needle.split(/\s+/).filter(function (w) { return w.length > 2; });
    var at = -1, i, j;
    for (i = 0; i < ls.length; i++) if (ls[i].indexOf(needle) !== -1) { at = i; break; }
    if (at === -1) {
      outer: for (i = 0; i < ls.length; i++) {
        for (j = 0; j < words.length; j++) if (ls[i].indexOf(words[j]) !== -1) { at = i; break outer; }
      }
    }
    if (at === -1) at = 0;
    var first = (at % 2 === 0) ? at : at - 1;
    return { a: ls[first] || '', b: ls[first + 1] || '', at: at };
  }

  /* فقط مسیرِ درون گنجور، نه هر چیزی که سرور بفرستد */
  function safeUrl(path) {
    var u = String(path || '');
    return /^\/[A-Za-z0-9\-_/%.]*$/.test(u) ? SITE + u : SITE;
  }

  function search(term, n, cb) {
    term = String(term || '').trim();
    if (!term) { cb(null, []); return; }
    var key = term + '|' + n;
    if (cache[key]) { cb(null, cache[key]); return; }
    var url = API + '?term=' + encodeURIComponent(term) + '&PageNumber=1&PageSize=' + n;
    var ctl = ('AbortController' in global) ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    fetch(url, { headers: { Accept: 'application/json' }, signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      })
      .then(function (rows) {
        clearTimeout(timer);
        var out = (rows || []).map(function (p) {
          var c = couplet(p, term);
          return {
            poet: (p.category && p.category.poet && (p.category.poet.nickname || p.category.poet.name)) || '',
            title: p.fullTitle || p.title || '',
            url: safeUrl(p.fullUrl),
            a: c ? c.a : '', b: c ? c.b : ''
          };
        }).filter(function (x) { return x.a; });
        cache[key] = out;
        cb(null, out);
      })
      .catch(function (e) { clearTimeout(timer); cb(e, null); });
  }

  global.Ganjoor = { search: search, couplet: couplet };
}(window));
