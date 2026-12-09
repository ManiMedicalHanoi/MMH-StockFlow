/* Kiểm thử v2.5: quỹ thời gian kho, giờ làm gửi Đàm Hà xác nhận, mã đăng nhập kho, người hỗ trợ, tích chọn / kéo thả phân việc, việc đã hoàn thành.
   Chạy: python3 -m http.server 8792 (gốc kho) rồi NODE_PATH=$(npm root -g) node tools/test/quy.cjs [thư mục ảnh] */
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || ''; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.SF_URL || 'http://localhost:8792/';
const T0 = new Date('2026-12-08T10:20:00+07:00');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ĐẠT ' : 'LỖI ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch();
  const M = require('./mock.cjs')();
  const errs = [];
  async function page(dev, opt) {
    const ctx = await b.newContext(Object.assign({}, dev, { timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN' }, opt || {}));
    await ctx.route(/script\.google\.com/, M.route);
    const pg = await ctx.newPage(); await pg.clock.setFixedTime(T0); pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { try { const p = JSON.parse(localStorage.getItem('mmh_sf_v1') || '{}'); p.hideInst = 1; localStorage.setItem('mmh_sf_v1', JSON.stringify(p)); } catch (e) {} });
    await pg.goto(BASE); await pg.waitForTimeout(500); return pg;
  }
  const shot = async (pg, n) => { if (OUT) await pg.screenshot({ path: path.join(OUT, n + '.png'), fullPage: false }); };
  const full = async (pg, n) => { if (OUT) await pg.screenshot({ path: path.join(OUT, n + '.png'), fullPage: true }); };
  const tab = async (pg, k) => { await pg.click('[data-tab="' + k + '"]:visible', { timeout: 1500 }).catch(async () => { await pg.click('#moreBtn'); await pg.click('[data-mtab="' + k + '"]'); }); await pg.waitForTimeout(300); };
  const staff = n => M.S.staff.find(s => s.name === n);
  const DAY = '2026-12-08', ND = '2026-12-09';

  /* ===== 1. Đàm Hà (máy tính): Quỹ giờ ===== */
  const q = await page({ viewport: { width: 1440, height: 1000 } });
  await q.click('#lgPinBox summary'); await q.fill('#lgPin', 'MMH2026'); await q.click('[data-role="ql"]'); await q.click('#lgGo'); await q.waitForTimeout(1500);
  const x = await q.$('[data-tutclose]'); if (x) await x.click();
  ok(Object.keys(M.S.codes).length === 3, 'dữ liệu mẫu: Hậu, Thảo, Phượng đều có mã đăng nhập (' + Object.values(M.S.codes).map(c => c.name).join(', ') + ')');
  await tab(q, 'quy');
  let t = await q.textContent('#main');
  ok(t.includes('Quỹ thời gian kho') && t.includes('Còn trống cho đơn hàng') && t.includes('Quỹ việc khác'), 'Quỹ giờ có giờ làm, đã giao, quỹ việc khác, còn trống');
  ok(t.includes('Giờ làm chờ bạn xác nhận') && t.includes('Sáng đi khám bệnh'), 'Phượng báo nghỉ buổi sáng ngày mai ⇒ chờ Đàm Hà xác nhận (kèm lý do)');
  ok((await q.$$('table.fc tbody tr')).length === 7, 'dự báo nhân lực 7 ngày làm việc');
  await full(q, 'q1_quy');
  const free0 = await q.evaluate(() => document.querySelectorAll('.qk .v')[3].textContent);
  await q.click('[data-rsv="' + DAY + '"]'); await q.waitForTimeout(300);
  const free1 = await q.evaluate(() => document.querySelectorAll('.qk .v')[3].textContent);
  ok(free0 !== free1, 'bật "Dùng quỹ việc khác" ⇒ giờ còn trống tăng (' + free0 + ' ⇒ ' + free1 + ')');
  await q.click('[data-rsv="' + DAY + '"]'); await q.waitForTimeout(200);
  await q.click('[data-hok]'); await q.waitForTimeout(500);
  ok(staff('Phượng').avail[ND].st === 'ok' && staff('Phượng').avail[ND].okBy, 'Đàm Hà bấm Xác nhận ⇒ giờ làm Phượng chuyển "đã xác nhận"');
  ok(M.S.events.some(e => e.k === 'availOk' && e.to.includes('Phượng')), 'Phượng được báo đã xác nhận');
  /* dừng giao việc cho 1 người (bấm 2 lần) */
  await q.click('[data-qstop="s-thao:1"]'); await q.waitForTimeout(150); await q.click('[data-qstop="s-thao:1"]'); await q.waitForTimeout(400);
  ok(staff('Thảo').stop && staff('Thảo').stop[DAY], 'Dừng giao việc hôm nay cho Thảo ⇒ giờ còn lại bỏ khỏi quỹ');
  ok((await q.textContent('#main')).includes('Dừng lúc'), 'thẻ của Thảo ghi "Dừng lúc …"');
  await q.click('[data-qstop="s-thao:0"]'); await q.waitForTimeout(400);
  ok(!(staff('Thảo').stop || {})[DAY], 'Mở lại nhận việc cho Thảo');

  /* ===== 2. Nhân sự: mã đăng nhập, thêm người hỗ trợ ===== */
  await tab(q, 'nhansu'); await q.waitForTimeout(600);
  t = await q.textContent('#main');
  ok(/\d{3} \d{3}/.test(t) && t.includes('Đổi mã'), 'Nhân sự hiện mã đăng nhập của từng người');
  await q.click('[data-pttype="help"]'); await q.fill('#ptName', 'Minh'); await q.click('[data-a3="addPart"]'); await q.waitForTimeout(800);
  const mc = Object.entries(M.S.codes).find(([k, v]) => v.name === 'Minh' && v.on);
  ok(staff('Minh') && staff('Minh').type === 'help' && mc, 'thêm "Minh · Nhân sự MMH hỗ trợ" ⇒ có hồ sơ + mã ' + (mc && mc[0]));
  ok(await q.isVisible('.codebig'), 'hiện hộp mã đăng nhập để gửi cho người hỗ trợ');
  await shot(q, 'q2_ma');
  await q.click('#ovs [data-close]'); await q.waitForTimeout(200);
  await full(q, 'q3_nhansu');

  /* ===== 3. Phân việc: tích chọn + kéo thả ===== */
  await tab(q, 'giao'); await q.click('[data-a2="auto"]'); await q.waitForTimeout(500);
  const nAll = (await q.$$('[data-pon]')).length;
  ok(nAll > 1, 'đề xuất có ' + nAll + ' việc, mỗi dòng có ô chọn');
  await q.click('[data-pon="0"]'); await q.waitForTimeout(200);
  ok((await q.textContent('[data-a2="send"]')).includes('(' + (nAll - 1) + ' việc)'), 'bỏ tích 1 dòng ⇒ nút gửi còn ' + (nAll - 1) + ' việc');
  ok((await q.textContent('.pfree')).includes('còn') || (await q.textContent('.pfree')).includes('vượt'), 'hiện giờ trống từng người sau khi phân');
  let moved = false;
  const pv = q.locator('.tl-b.pv[draggable]').first();
  if (await pv.count()) {
    const who0 = await pv.evaluate(el => el.closest('.tl-r').dataset.who);
    const target = ['Hậu', 'Thảo', 'Phượng'].find(w => w !== who0);
    await pv.dragTo(q.locator('.tl-r[data-who="' + target + '"] .tl-t'), { targetPosition: { x: 8, y: 8 } }); await q.waitForTimeout(300);
    moved = (await q.textContent('#toasts')).includes('Đã chuyển cho ' + target) || (await q.textContent('#toasts')).includes('không nhận công đoạn');
  }
  ok(moved, 'kéo khối đề xuất sang hàng người khác ⇒ đổi người làm');
  await full(q, 'q4_phanviec');
  const before = M.S.tasks.length; await q.click('[data-a2="send"]'); await q.waitForTimeout(700);
  ok(M.S.tasks.length - before === nAll - 1, 'chỉ gửi các việc đã tích (' + (M.S.tasks.length - before) + ')');

  /* ===== 4. Minh (điện thoại) vào bằng mã: khai giờ, chỉ thấy việc của mình, kết thúc hỗ trợ ===== */
  const m = await page(devices['iPhone 13']);
  ok(await m.isVisible('#lgSc'), 'màn đăng nhập có ô mã nhân viên kho');
  await shot(m, 'q5_dangnhap');
  await m.fill('#lgSc', '000000'); await m.click('#lgScGo'); await m.waitForTimeout(500);
  ok((await m.textContent('#lgScErr')).includes('không đúng'), 'mã sai ⇒ báo lỗi');
  await m.fill('#lgSc', mc[0]); await m.click('#lgScGo'); await m.waitForTimeout(1200);
  ok((await m.textContent('#top')).includes('Minh'), 'vào bằng mã ⇒ đúng người (Minh)');
  ok(!(await m.$('#roleBtn .lucide-swap')) && (await m.$$('#bnav [data-tab]')).length === 2, 'chỉ có 2 mục: Việc của tôi, Giờ làm');
  await tab(m, 'gio');
  await m.click('[data-hpre="' + staff('Minh').id + '|' + DAY + ':2"]'); await m.waitForTimeout(200);
  await m.click('[data-hpre="' + staff('Minh').id + '|' + ND + ':3"]'); await m.waitForTimeout(200);
  await m.fill('[data-hnote="' + staff('Minh').id + '|' + ND + '"]', 'Họp phòng'); await m.waitForTimeout(100);
  await shot(m, 'q6_giolam');
  ok(await m.isVisible('[data-hsend]'), 'thanh "Gửi Đàm Hà xác nhận" hiện khi có ngày chưa gửi');
  await m.click('[data-hsend]'); await m.waitForTimeout(600);
  const ma = staff('Minh').avail;
  ok(ma[DAY] && ma[DAY].st === 'wait' && JSON.stringify(ma[DAY].s) === JSON.stringify([['13:00', '17:00']]) && ma[ND] && ma[ND].leave === 'day' && ma[ND].note === 'Họp phòng', 'gửi 2 ngày 1 lần: chiều nay + báo nghỉ ngày mai (lý do) ⇒ chờ xác nhận');
  ok(M.S.events.some(e => e.k === 'avail' && e.by === 'Minh' && e.to.includes('ql')), 'Đàm Hà nhận thông báo giờ làm của Minh');
  await full(m, 'q7_giolam_gui');
  await tab(m, 'viec');
  ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'điện thoại không tràn ngang');
  if (process.env.DBG) console.log((await m.textContent('#main')).slice(0,400));
  await m.click('[data-t="stop"]'); await m.waitForTimeout(200); await m.click('[data-t="stop"]'); await m.waitForTimeout(500);
  ok(staff('Minh').stop && staff('Minh').stop[DAY], 'Minh bấm dừng nhận việc ⇒ phần giờ còn lại bỏ khỏi quỹ');
  ok(M.S.events.some(e => e.k === 'stop' && e.by === 'Minh'), 'Đàm Hà được báo');
  await shot(m, 'q8_dung');

  /* ===== 5. Hậu vào bằng mã: chỉ thấy việc của Hậu; máy chủ chặn sửa việc người khác ===== */
  const hc = Object.entries(M.S.codes).find(([k, v]) => v.name === 'Hậu')[0];
  const h = await page(devices['Pixel 7']);
  await h.fill('#lgSc', hc); await h.click('#lgScGo'); await h.waitForTimeout(1200);
  const seen = await h.evaluate(() => JSON.parse(localStorage.getItem('mmh_sf_v1')).cache.tasks.map(t => [t.who, t.pair]));
  ok(seen.length > 0 && seen.every(([w, p]) => w === 'Hậu' || p === 'Hậu'), 'Hậu chỉ nhận dữ liệu việc của mình (' + seen.length + ' việc)');
  const deny = M.handle({ action: 'sfSave', sc: hc, items: JSON.stringify([{ k: 't', obj: Object.assign({}, M.S.tasks.find(t => t.who === 'Thảo'), { st: 'done' }) }]), evs: '[]' });
  ok(deny.code === 'DENY', 'máy chủ chặn Hậu sửa việc của Thảo');
  await shot(h, 'q9_hau');

  /* ===== 6. Đàm Hà: Cần làm có giờ chờ xác nhận + Thống kê việc đã hoàn thành ===== */
  await q.reload(); await q.waitForTimeout(800); await tab(q, 'can');
  ok((await q.textContent('#main')).includes('Minh gửi giờ làm') || (await q.textContent('#main')).includes('Minh báo nghỉ'), 'Cần làm của Đàm Hà có giờ làm Minh chờ xác nhận');
  await tab(q, 'quy'); await q.click('[data-hokall]'); await q.waitForTimeout(500);
  ok(staff('Minh').avail[DAY].st === 'ok' && staff('Minh').avail[ND].st === 'ok', 'Xác nhận tất cả');
  await tab(q, 'thongke'); await q.click('[data-tkpo]'); await q.click('[data-tkp="fy"]'); await q.waitForTimeout(300);
  t = await q.textContent('#main');
  ok(t.includes('Việc kho') && t.includes('Định mức') && /sự cố/i.test(t), 'Thống kê ▸ Việc kho đã hoàn thành (định mức, thực tế, sự cố)');
  await full(q, 'q10_thongke');
  ok(!errs.length, 'không lỗi trang ' + errs.join(' | '));
  await b.close();
  console.log(fail ? fail + ' LỖI' : 'TẤT CẢ ĐẠT'); process.exit(fail ? 1 : 0);
})();
