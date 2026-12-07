/* Kiểm thử trọn luồng 1 đơn (mã thử, đổi vai) với máy chủ giả lập.
   Chạy: python3 -m http.server 8792 (gốc kho) rồi NODE_PATH=$(npm root -g) node tools/test/flow.cjs [thư mục ảnh] */
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || ''; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.SF_URL || 'http://localhost:8792/';
const IMG = path.join(require('os').tmpdir(), 'sf_test.png');
fs.writeFileSync(IMG, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
let fail = 0; const ok = (c, m) => { console.log((c ? 'ĐẠT ' : 'LỖI ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch();
  const M = require('./mock.cjs')();
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN' }));
  await ctx.route(/script\.google\.com/, M.route);
  const pg = await ctx.newPage();
  await pg.clock.setFixedTime(new Date('2026-12-07T09:10:00+07:00'));
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(BASE); await pg.waitForTimeout(600);
  const shot = async n => { if (OUT) await pg.screenshot({ path: path.join(OUT, n + '.png') }); };
  // đăng nhập mã thử, vai Đàm Việt
  ok(await pg.isVisible('#lgInst'), 'màn đầu có nút Cài app');
  await shot('01_login');
  await pg.click('#lgPinBox summary'); await pg.fill('#lgPin', 'MMH2026'); await pg.click('[data-role="ss"]'); await pg.click('#lgGo');
  await pg.waitForTimeout(1200);
  ok(await pg.isVisible('[data-tutclose]'), 'hướng dẫn thử tự mở lần đầu');
  await pg.click('[data-tutclose]');
  ok(M.S.orders.length > 0, 'dữ liệu mẫu được tạo (' + M.S.orders.length + ' đơn)');
  ok(await pg.isVisible('.hello'), 'vào màn Cần làm');
  ok(await pg.isVisible('#instBtn'), 'thanh trên có nút Cài app');
  await shot('02_can_ss');
  const closeAll = async () => { for (let i = 0; i < 3; i++) { const x = await pg.$('#ovs [data-close]'); if (!x) break; await x.click().catch(() => {}); await pg.waitForTimeout(150); } };
  const role = async r => { await closeAll(); await pg.click('#roleBtn'); await pg.click('[data-role="' + r + '"]'); await pg.waitForTimeout(300); };
  const open = async code => { await pg.evaluate(c => { location.hash = ''; }, code); const id = M.S.orders.find(o => o.code === code).id; await pg.evaluate(id => { location.hash = '#o=' + id; }, id); await pg.waitForTimeout(400); };
  const up = async (sel) => { await pg.setInputFiles(sel, IMG); await pg.waitForTimeout(500); };
  // tạo đơn
  await pg.click('[data-tab="don"]:visible'); await pg.click('#newOrd'); await pg.waitForTimeout(200);
  await pg.selectOption('#cNpp', 'Meci'); await pg.waitForTimeout(150);
  ok((await pg.textContent('.sheet')).includes('/3 đơn lớn'), 'form tạo đơn hiện số đơn tháng theo SOP (3 lớn / 5 bổ sung)');
  await pg.fill('#cPo', 'PO-TEST-01'); await up('#fs_po_po');
  await shot('03_create');
  await pg.click('#cSave'); await pg.waitForTimeout(800);
  const o = M.S.orders.find(x => x.po === 'PO-TEST-01'); ok(!!o, 'đơn mới lưu lên máy chủ: ' + (o && o.code));
  ok(o && o.kind === 'lon' && o.rcv > 0, 'đơn có loại + giờ nhận PO');
  const code = o.code;
  await pg.click('[data-a="tonOk"]'); await pg.waitForTimeout(500);
  const ev1 = M.S.events.find(e => e.k === 'ngayReq' && e.o === code); ok(ev1 && ev1.lv === 2 && ev1.to.includes('ql'), 'kiểm tồn ⇒ sự kiện xin ngày giao mức 2 tới Đàm Hà');
  await closeAll();
  // Đàm Hà
  await role('ql'); await pg.click('[data-tab="can"]:visible');
  ok((await pg.textContent('#main')).includes('Xác nhận ngày giao'), 'Đàm Hà thấy việc Xác nhận ngày giao trong Cần làm');
  await shot('04_can_ql');
  await open(code); await pg.click('[data-a="ngayOk"]'); await pg.waitForTimeout(500);
  ok(M.S.orders.find(x => x.code === code).steps.ngay.done, 'đã xác nhận ngày giao');
  // Đàm Việt gửi PI
  await role('ss'); await open(code);
  ok(await pg.isVisible('#piAmt'), 'Đàm Việt có khung Gửi xác nhận + PI');
  await shot('05_pi');
  await pg.fill('#piAmt', '20.000.000'); await up('#fs_pi_pi'); await pg.click('[data-a="piOk"]'); await pg.waitForTimeout(500);
  const o2 = M.S.orders.find(x => x.code === code); ok(o2.amount === 20000000 && o2.steps.pi.done && o2.steps.pi.mins != null, 'PI lưu giá trị + số phút làm việc (P2-03): ' + (o2.steps.pi && o2.steps.pi.mins));
  await open(code); await up('#fs_chot_email'); await pg.click('[data-a="chotOk"]'); await pg.waitForTimeout(500);
  ok(M.S.orders.find(x => x.code === code).steps.chot.done, 'NPP chốt đơn');
  // Đàm Hà giao việc
  await role('ql'); await pg.click('[data-tab="giao"]:visible'); await pg.waitForTimeout(200);
  await pg.click('[data-asel="' + o.id + '"]').catch(() => {}); await pg.waitForTimeout(200);
  await shot('07_giao');
  await pg.click('[data-a2="send"]', { timeout: 5000 }); await pg.waitForTimeout(600);
  const ts = M.S.tasks.filter(t => t.oid === o.id); ok(ts.length >= 3, 'giao ' + ts.length + ' việc đóng gói');
  const asg = M.S.events.find(e => e.k === 'assign' && e.o === code); ok(asg && asg.lv === 2, 'giao việc ⇒ thông báo mức 2 tới nhân viên');
  // nhân viên làm cả 3 khâu: đánh dấu xong qua máy chủ giả (nhanh)
  M.S.tasks.forEach(t => { if (t.oid === o.id) { t.st = 'done'; t.doneAt = Date.parse('2026-12-07T09:00:00+07:00'); t.used = t.plan; t._ver++; } }); M.S.ver++;
  await pg.waitForTimeout(4500);
  // Kế toán: thanh toán một phần
  await role('kt'); await open(code);
  await pg.fill('#ttAmt', '8.000.000'); await up('#fs_tt_unc'); await pg.click('[data-a="ttOk"]'); await pg.waitForTimeout(500);
  let o3 = M.S.orders.find(x => x.code === code); ok(!o3.steps.tt.done && o3.steps.tt.pays.length === 1, 'thanh toán một phần: chưa đủ, chưa mở khoá giao');
  ok(M.S.events.some(e => e.k === 'partpay' && e.o === code && e.lv === 2), 'báo Đàm Việt còn thiếu tiền (mức 2)');
  await shot('06_partpay');
  await open(code); await up('#fs_tt_unc'); await pg.click('[data-a="ttOk"]'); await pg.waitForTimeout(500);
  o3 = M.S.orders.find(x => x.code === code);   ok(o3.steps.tt.done, 'đủ tiền ⇒ xác nhận thanh toán');
  ok(M.S.events.some(e => e.k === 'readyShip' && e.o === code), 'đóng thùng xong + đủ tiền ⇒ "Giao được" tới Đàm Hà + Đàm Việt');
  // Đàm Hà giao
  await role('ql'); await open(code); await up('#fs_giao_px'); await pg.click('[data-a="giaoOk"]'); await pg.waitForTimeout(500);
  ok(M.S.orders.find(x => x.code === code).steps.giao.done, 'đã giao hàng');
  ok(M.S.events.some(e => e.k === 'vatReq' && e.o === code && e.to.includes('kt')), 'giao xong ⇒ Kế toán nhận việc xuất HĐ VAT');
  // Kế toán VAT
  await role('kt'); await closeAll(); await pg.click('[data-tab="can"]:visible');
  ok((await pg.textContent('#main')).includes('Xuất HĐ VAT'), 'Kế toán thấy Xuất HĐ VAT trong Cần làm');
  await open(code); await pg.fill('#vatNo', '0001234'); await up('#fs_vat_vat'); await pg.click('[data-a="vatOk"]'); await pg.waitForTimeout(500);
  ok(M.S.orders.find(x => x.code === code).steps.vat.done, 'đơn đóng hoàn toàn (đã HĐ VAT)');
  // mức thông báo: việc lặt vặt không đẩy
  const lv0 = M.S.events.filter(e => e.lv === 0).map(e => e.k); ok(lv0.every(k => ['new', 'accept', 'start', 'pause', 'tick', 'taskdone', 'shift', 'staff', 'reset'].includes(k)), 'sự kiện lặt vặt ở mức 0: ' + [...new Set(lv0)].join(','));
  // điện thoại: không tràn ngang
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'điện thoại không tràn ngang');
  ok(!errs.length, 'không lỗi trang ' + errs.join(' | '));
  await b.close();
  console.log(fail ? fail + ' LỖI' : 'TẤT CẢ ĐẠT'); process.exit(fail ? 1 : 0);
})();
