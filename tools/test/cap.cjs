/* Chụp ảnh MMH StockFlow với máy chủ giả lập.
   Chạy: python3 -m http.server 8792 (gốc kho) rồi NODE_PATH=$(npm root -g) node tools/test/cap.cjs <thư mục ảnh> [vai…]
   Vai: admin gd hod ql ss kt xnk nv:Hậu … (mặc định: ql ss kt nv:Hậu gd) */
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = process.argv[2] || 'shots';
const ROLES = process.argv.slice(3).length ? process.argv.slice(3) : ['ql', 'ss', 'kt', 'nv:Hậu', 'gd'];
const BASE = process.env.SF_URL || 'http://localhost:8792/';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const M = require('./mock.cjs')();
  // dữ liệu mẫu: vào 1 lần bằng admin để app tự tạo (sfReset)
  async function page(dev, role) {
    const ctx = await b.newContext(dev === 'm' ? Object.assign({}, devices['iPhone 13'], { deviceScaleFactor: 1, timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN' }) : { viewport: { width: 1440, height: 900 }, timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN' });
    await ctx.route(/script\.google\.com/, M.route);
    const pg = await ctx.newPage();
    if (process.env.SF_TIME !== '0') await pg.clock.setFixedTime(new Date(process.env.SF_TIME || '2026-12-07T10:20:00+07:00'));
    const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const r = role.indexOf('nv:') === 0 ? { role: 'nv', staff: role.slice(3) } : { role, staff: '' };
    await pg.addInitScript(r => { localStorage.setItem('mmh_sf_v1', JSON.stringify({ pin: 'MMH2026', role: r.role, staff: r.staff, tab: '', tutOpen: 0, tutDone: { intro: 1 } })); }, r);
    await pg.goto(BASE);
    await pg.waitForTimeout(1800);
    return { ctx, pg, errs };
  }
  for (const role of ROLES) for (const dev of ['d', 'm']) {
    const { ctx, pg, errs } = await page(dev, role);
    const nm = role.replace(':', '-') + '_' + dev;
    await pg.screenshot({ path: path.join(OUT, nm + '.png'), fullPage: dev === 'd' });
    // mở đơn đầu tiên (không phải nhân viên kho)
    const o = await pg.$('#main [data-cord]') || await pg.$('#main [data-ord]');
    if (o) { await o.click(); await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(OUT, nm + '_order.png') }); }
    const ow = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    console.log(nm, 'tràn ngang', ow, errs.length ? 'LỖI ' + errs.join(' | ') : '');
    await ctx.close();
  }
  await b.close();
})();
