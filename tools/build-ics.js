/* ساختن فایل‌های آمادهٔ اشتراک .ics — اجرا:  node tools/build-ics.js  */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { console, Date, Math, Array, String, Object, JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['jalali.js', 'data.js', 'calendar.js', 'ics.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'assets/js', f), 'utf8'), ctx, { filename: f });
}
const FROM = 1400, TO = 1450, STAMP = '20261129T000000Z';
for (const [mode, name] of [['rasmi', 'namrooz.ics'], ['fasli', 'namrooz-zartoshti.ics']]) {
  const out = ctx.Ics.build({ from: FROM, to: TO, mode, stamp: STAMP });
  fs.writeFileSync(path.join(root, name), out);
  const events = (out.match(/BEGIN:VEVENT/g) || []).length;
  console.log(`${name}: ${events} رویداد، ${(Buffer.byteLength(out) / 1024).toFixed(0)} کیلوبایت، ${FROM}–${TO}`);
}
