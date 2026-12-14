/* Kiểm thử chế độ "thử thật": đăng nhập email công ty (phiên mmh_tk giả), vai theo Admin phân, không đổi vai được.
   Chạy: python3 -m http.server 8792 (gốc kho) rồi NODE_PATH=$(npm root -g) node tools/test/real.cjs [thư mục ảnh] */
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || ''; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.SF_URL || 'http://localhost:8792/';
let fail = 0; const ok = (c, m) => { console.log((c ? 'ĐẠT ' : 'LỖI ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch();
  const people = { 'tk.ha': { pic: 'Dam Ha', who: 'Dam Ha', role: 'ql', admin: false }, 'tk.giang': { pic: 'Giang', who: 'Giang', role: 'admin', admin: true }, 'tk.new': { pic: 'Nguoi Moi', who: 'Nguoi Moi', role: '', admin: false } };
  const M = require('./mock.cjs')({ people });
  M.S.peopleList = [{ pic: 'Dam Ha', dept: 'Back office', role: 'ql' }, { pic: 'Hau', dept: 'Back office', role: '' }];
  const orig = M.handle; M.handle = p => {
    if (p.action === 'sfPeople') return { ok: true, people: M.S.peopleList };
    if (p.action === 'sfPeopleSave') { const x = M.S.peopleList.find(y => y.pic === p.pic); if (x) { x.role = p.role; x.staff = p.staff; } return { ok: true, people: M.S.peopleList }; }
    if (p.action === 'rhAuthStart') { M.S.authCalls = (M.S.authCalls || []).concat('start'); return { ok: true, gap: 45 }; }
    if (p.action === 'rhAuthVerify') return p.code === '123456' ? { ok: true, token: 'tk.ha', exp: Date.now() + 365 * 864e5, user: { pic: 'Dam Ha', email: 'dam.ha@mani.inc', local: 'dam.ha' } } : { ok: false, error: 'Mã chưa đúng.' };
    if (/^rhAuthPw/.test(p.action)) { M.S.pwCalls = (M.S.pwCalls || 0) + 1; return { ok: false }; }
    return orig(p);
  };
  const route = async r => { const req = r.request(), u = new URL(req.url()); let p = Object.fromEntries(u.searchParams);
    if (req.method() === 'POST') { const bb = new URLSearchParams(req.postData() || ''); p = Object.assign(p, { action: bb.get('action') }, JSON.parse(bb.get('payload') || '{}')); }
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(M.handle(p)) }); };
  async function page(tk) {
    const ctx = await b.newContext(Object.assign({}, devices['iPhone 13'], { timezoneId: 'Asia/Ho_Chi_Minh' }));
    await ctx.route(/script\.google\.com/, route);
    const pg = await ctx.newPage(); await pg.clock.setFixedTime(new Date('2026-12-07T10:20:00+07:00'));
    if (tk) await pg.addInitScript(t => localStorage.setItem('mmh_tk', t), tk);
    await pg.goto(BASE); await pg.waitForTimeout(700); return { ctx, pg };
  }
  // dữ liệu mẫu: Admin vào trước (app tự tạo dữ liệu)
  let { ctx, pg } = await page('tk.giang');
  ok(await pg.isVisible('#lgTk'), 'máy đã có phiên công ty ⇒ nút "Vào bằng tài khoản của tôi"');
  await pg.click('#lgTk'); await pg.waitForTimeout(1500);
  ok(M.S.orders.length > 0, 'Admin vào ⇒ dữ liệu mẫu được tạo');
  ok(await pg.isVisible('[data-tab="thamgia"]') || (await pg.$$('[data-tab="thamgia"]')).length > 0, 'Admin có mục Người thử');
  await pg.evaluate(() => { const P = JSON.parse(localStorage.mmh_sf_v1); P.tab = 'thamgia'; localStorage.mmh_sf_v1 = JSON.stringify(P); }); await pg.reload(); await pg.waitForTimeout(1500);
  ok((await pg.textContent('#main')).includes('Dam Ha'), 'màn Người thử liệt kê người tham gia');
  if (OUT) await pg.screenshot({ path: path.join(OUT, 'r1_thamgia.png') });
  await ctx.close();
  // Đàm Hà thật
  ({ ctx, pg } = await page(''));
  ok(!(await pg.$('input[type=password]')), 'màn đăng nhập không còn ô mật khẩu');
  await pg.fill('#lgEmail', 'dam.ha@mani.inc'); await pg.click('#lgEmailGo'); await pg.waitForTimeout(600);
  ok(await pg.isVisible('#lgCode') && (await pg.textContent('#lgResend')).includes('Gửi lại mã') && await pg.isVisible('#lgBack'), 'email ⇒ bước nhập mã 6 số (Gửi lại mã · Đổi email)');
  await pg.fill('#lgCode', '123456'); await pg.waitForTimeout(1500);
  ok(await pg.isVisible('.hello'), 'nhập mã 6 số ⇒ vào màn Cần làm');
  ok(await pg.evaluate(() => { try { const o = JSON.parse(localStorage.mmh_tk); return o.tk === 'tk.ha' && o.exp > Date.now(); } catch (e) { return false; } }), 'phiên lưu dạng JSON dùng chung các app MMH');
  ok(!M.S.pwCalls, 'không gọi rhAuthPw / rhAuthPwSet');
  ok((await pg.textContent('.hello')).includes('Dam Ha'), 'tên theo tài khoản thật');
  ok(!(await pg.textContent('#roleBtn')).includes('⇆') && !(await pg.$('#tutBtn')), 'người thật không có đổi vai / hướng dẫn nhiều vai');
  await pg.click('#roleBtn'); await pg.waitForTimeout(200);
  ok(!(await pg.$('#ovs [data-role]')), 'hộp tài khoản không cho đổi vai');
  if (OUT) await pg.screenshot({ path: path.join(OUT, 'r2_ha.png') });
  await pg.click('#ovs [data-close]');
  const o = M.S.orders.find(x => x.code === 'HV 261202');
  await pg.evaluate(id => { location.hash = '#o=' + id; }, o.id); await pg.waitForTimeout(400);
  ok(await pg.isVisible('[data-a="ngayOk"]'), 'Đàm Hà thật có nút Xác nhận ngày giao'); await pg.click('[data-a="ngayOk"]'); await pg.waitForTimeout(600);
  const last = M.S.events[M.S.events.length - 1];
  ok(last && last.by === 'Dam Ha' && last.to.includes('ss'), 'thao tác ghi đúng người thật: ' + (last && last.by));
  await ctx.close();
  // người chưa được phân vai
  ({ ctx, pg } = await page('tk.new')); await pg.click('#lgTk'); await pg.waitForTimeout(1200);
  ok((await pg.textContent('#main')).includes('Tiến độ') || (await pg.textContent('body')).includes('chưa được phân vai'), 'chưa phân vai ⇒ chỉ xem');
  await ctx.close();
  await b.close();
  console.log(fail ? fail + ' LỖI' : 'TẤT CẢ ĐẠT'); process.exit(fail ? 1 : 0);
})();
