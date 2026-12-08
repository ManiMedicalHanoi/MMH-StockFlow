/* Kiểm thử phần kho v2.1: giờ làm (khung giờ, báo Đàm Hà, chia lại), báo sự cố trọn luồng, việc chuyển sang ngày mới, lịch giờ.
   Chạy: python3 -m http.server 8792 (gốc kho) rồi NODE_PATH=$(npm root -g) node tools/test/kho.cjs [thư mục ảnh] */
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || ''; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.SF_URL || 'http://localhost:8792/';
const vnMin = ts => { const d = new Date(ts + 7 * 36e5); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
let fail = 0; const ok = (c, m) => { console.log((c ? 'ĐẠT ' : 'LỖI ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch();
  const M = require('./mock.cjs')();
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN' }));
  await ctx.route(/script\.google\.com/, M.route);
  const pg = await ctx.newPage(); await pg.clock.setFixedTime(new Date('2026-12-08T10:20:00+07:00'));
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(BASE); await pg.waitForTimeout(500);
  await pg.click('#lgPinBox summary'); await pg.fill('#lgPin', 'MMH2026'); await pg.click('[data-role="ql"]'); await pg.click('#lgGo'); await pg.waitForTimeout(1500);
  const x = await pg.$('[data-tutclose]'); if (x) await x.click();
  const shot = async n => { if (OUT) await pg.screenshot({ path: path.join(OUT, n + '.png') }); };
  const closeAll = async () => { for (let i = 0; i < 3; i++) { const c = await pg.$('#ovs [data-close]:visible'); if (!c) break; await c.click().catch(() => {}); await pg.waitForTimeout(150); } };
  const role = async r => { await closeAll(); await pg.click('#roleBtn'); await pg.click('[data-role="' + r + '"]'); await pg.waitForTimeout(300); };
  const T = id => M.S.tasks.find(t => t.id === id);
  // 1. Việc chuyển từ hôm trước: SPI lấy hàng của Hậu (ngày 07/12, chưa làm) hiện trong lịch hôm nay
  await role('nv:Hậu');
  ok((await pg.textContent('#main')).includes('chuyển từ'), 'việc chưa xong hôm trước tự sang lịch hôm nay (giữ người cũ)');
  ok(/\d{2}:\d{2}–\d{2}:\d{2}/.test(await pg.textContent('#main')), 'việc của tôi có giờ bắt đầu – kết thúc');
  ok(await pg.isVisible('#runClock'), 'việc đang làm có đồng hồ đếm ngược');
  // chuông nhắc trong app khi còn ≤ 10 phút theo định mức (máy chủ nhắc bằng thông báo đẩy khi app đóng)
  await pg.clock.setFixedTime(new Date('2026-12-08T10:33:00+07:00')); const al = await pg.waitForFunction(() => document.querySelector('#toasts').textContent.includes('phút theo định mức'), null, { timeout: 25000 }).then(() => true).catch(() => false);
  ok(al, 'còn ≤ 10 phút ⇒ chuông + thẻ nhắc có nút Xin thêm 15 phút');
  await shot('k1b_nhac');
  await pg.clock.setFixedTime(new Date('2026-12-08T10:20:00+07:00'));
  // xin thêm thời gian từ thẻ đang làm
  const p0 = T('t2').plan; await pg.click('[data-t="more"]'); await pg.waitForTimeout(400);
  ok(T('t2').plan === p0 + 15 && T('t2').ext === 15, 'bấm +15 phút ⇒ định mức việc tăng 15 phút');
  ok(M.S.events.some(e => e.k === 'more' && e.to.includes('ql')), 'Đàm Hà được báo nhân viên xin thêm thời gian');
  // bấm nút "Xin thêm 15 phút" trên thông báo màn hình khoá ⇒ app mở #t=<việc>:more
  await pg.evaluate(() => { location.hash = '#t=t2:more'; }); await pg.waitForTimeout(500);
  ok(T('t2').ext === 30, 'nút trên thông báo màn hình khoá cũng xin thêm được (lần 2: tổng 30 phút)');
  ok(M.S.events.filter(e => e.k === 'more').slice(-1)[0].lv === 2, 'xin thêm từ 30 phút ⇒ Đàm Hà nhận chuông');
  await shot('k1_viec');
  // 2. Báo sự cố: chọn loại, ghi chú ⇒ việc dừng, Đàm Hà nhận chuông mức 2
  await pg.click('[data-t="issue"]'); await pg.waitForTimeout(200);
  ok((await pg.textContent('#ovs')).includes('Đồng hồ việc này dừng'), 'hộp báo sự cố nói rõ điều gì xảy ra tiếp theo');
  await pg.click('[data-ity="Thiếu hàng"]'); await pg.fill('#issNote', 'thiếu 40 cái trâm #25'); await shot('k2_suco');
  await pg.click('[data-a="issSend"]'); await pg.waitForTimeout(500);
  ok(T('t2').st === 'issue' && T('t2').issue.st === 'open' && T('t2').issue.type === 'Thiếu hàng', 'việc chuyển trạng thái sự cố, đồng hồ dừng');
  ok(M.S.events.some(e => e.k === 'issue' && e.lv === 2 && e.to.includes('ql')), 'Đàm Hà nhận thông báo sự cố mức 2');
  ok(M.S.events.some(e => e.k === 'issue' && e.to.includes('ss')), 'Đàm Việt được báo (thiếu hàng có thể cần hỏi NPP)');
  // 3. Đàm Hà: Cần làm có sự cố ⇒ mở đơn ⇒ Cần NPP đồng ý
  await role('ql'); await pg.click('[data-tab="can"]:visible'); await pg.waitForTimeout(200);
  ok((await pg.textContent('#main')).includes('Sự cố · Thiếu hàng'), 'Đàm Hà thấy sự cố trong Cần làm');
  const nd = M.S.orders.find(o => o.code === 'ND 261201');
  await pg.evaluate(id => { location.hash = '#o=' + id; }, nd.id); await pg.waitForTimeout(400); await shot('k3_ql_suco');
  await pg.fill('#isr_t2', 'kho hết, hỏi NPP giao phần có'); await pg.click('[data-isr="t2:npp"]'); await pg.waitForTimeout(400);
  ok(T('t2').issue.st === 'npp', 'Đàm Hà chuyển sự cố sang Đàm Việt hỏi NPP');
  // 4. Đàm Việt: NPP đồng ý ⇒ kho làm tiếp
  await role('ss'); await pg.click('[data-tab="can"]:visible'); await pg.waitForTimeout(200);
  ok((await pg.textContent('#main')).includes('Hỏi Nam Dũng về sự cố'), 'Đàm Việt thấy việc hỏi NPP trong Cần làm');
  await pg.evaluate(id => { location.hash = ''; location.hash = '#o=' + id; }, nd.id); await pg.waitForTimeout(400);
  await pg.fill('#isr_t2', 'NPP đồng ý giao 500 cái'); await pg.click('[data-isr="t2:nppok"]'); await pg.waitForTimeout(400);
  ok(T('t2').st === 'pause' && !T('t2').issue && (T('t2').issues || []).length === 1, 'sự cố đóng, việc trở lại để Hậu làm tiếp (lưu lịch sử sự cố)');
  ok(M.S.events.some(e => e.k === 'issueRes' && e.to.includes('Hậu') && e.lv === 2), 'Hậu nhận thông báo làm tiếp');
  // 5. Đàm Hà phân việc trước (Thảo nhận việc buổi chiều), rồi Thảo khai chiều nghỉ ⇒ Đàm Hà nhận chuông + chia lại
  await role('ql'); await pg.click('[data-tab="giao"]:visible'); await pg.waitForTimeout(200); await pg.click('[data-a2="auto"]'); await pg.waitForTimeout(300); await pg.click('[data-a2="send"]'); await pg.waitForTimeout(500);
  const pm = M.S.tasks.filter(t => t.who === 'Thảo' && t.st === 'new' && t.date === '2026-12-08' && t.pStart && vnMin(t.pStart) >= 13 * 60);
  ok(pm.length > 0, 'Thảo có ' + pm.length + ' việc buổi chiều trước khi đổi giờ');
  await role('nv:Thảo'); await pg.click('[data-tab="gio"]:visible'); await pg.waitForTimeout(200);
  const k = 's-thao|2026-12-08';
  await pg.click('[data-hpre="' + k + ':1"]'); await pg.waitForTimeout(200); await shot('k4_gio');
  await pg.click('[data-hsend]'); await pg.waitForTimeout(500);
  const th = M.S.staff.find(s => s.name === 'Thảo');
  ok(JSON.stringify(th.avail['2026-12-08'].s) === JSON.stringify([['08:15', '12:00']]), 'lưu khung giờ 8:15–12:00 (không còn "cả ngày" / số giờ part-time)');
  const av = M.S.events.find(e => e.k === 'avail' && e.to.includes('ql')); ok(av && av.lv === 2, 'Đàm Hà nhận chuông khi Thảo đổi giờ làm: ' + (av && av.t));
  // 6. Đàm Hà: Cần làm có "đổi giờ làm" ⇒ Phân việc ⇒ tự động phân, việc của Thảo vượt giờ được chia lại
  await role('ql'); await pg.click('[data-tab="can"]:visible'); await pg.waitForTimeout(200);
  ok((await pg.textContent('#main')).includes('Thảo gửi giờ làm') && (await pg.textContent('#main')).includes('chờ xác nhận'), 'Cần làm của Đàm Hà có thẻ "Thảo gửi giờ làm · chờ xác nhận"');
  await pg.click('[data-cgo^="giao:"]'); await pg.waitForTimeout(300);
  await pg.click('[data-a2="auto"]'); await pg.waitForTimeout(400); await shot('k5_phanlai');
  await pg.click('[data-a2="send"]'); await pg.waitForTimeout(600);
  const th2 = M.S.staff.find(s => s.name === 'Thảo'); ok(th2.avail['2026-12-08'].ack >= th2.avail['2026-12-08'].conf, 'gửi phân việc ⇒ đánh dấu đã xử lý thay đổi giờ của Thảo');
  ok(pm.every(x => !M.S.tasks.some(t => t.id === x.id && t.who === 'Thảo')), 'việc buổi chiều của Thảo đã được chia cho người khác');
  ok(M.S.events.some(e => e.to.includes('Thảo') && /đã đổi|bỏ/.test((e.t || '') + (e.b || ''))), 'Thảo được báo lịch đã đổi');
  ok(M.S.tasks.filter(t => (t.who === 'Thảo' || t.pair === 'Thảo') && t.date === '2026-12-08' && t.st === 'new' && t.pEnd).every(t => vnMin(t.pEnd) <= 12 * 60 + 1), 'việc mới của Thảo hôm nay đều kết thúc trước 12:00');
  // 6b. Lịch sử: đơn đã giao + sự cố, nhật ký đầy đủ của đơn; bảng ai nhận gì
  await pg.click('[data-tab="tong"]:visible', { timeout: 1500 }).catch(async () => { await pg.click('#moreBtn'); await pg.click('[data-mtab="tong"]'); }); await pg.waitForTimeout(200); await pg.click('[data-flt="hist"]'); await pg.waitForTimeout(300);
  const mt = await pg.textContent('#main');
  ok(mt.includes('Đơn đã giao') && mt.includes('Sự cố đã xảy ra') && mt.includes('Thiếu hàng'), 'Toàn cảnh ▸ Lịch sử: đơn đã giao + sự cố đã xảy ra (kể cả đã xử lý)');
  await shot('k6_lichsu');
  await pg.evaluate(id => { location.hash = '#o=' + id; }, nd.id); await pg.waitForTimeout(600);
  ok(M.S.calls.includes('sfHist'), 'mở đơn ⇒ tải nhật ký đầy đủ từ máy chủ');
  ok((await pg.textContent('#ovs')).includes('Sự cố của đơn'), 'hành trình đơn có mục Sự cố của đơn');
  await closeAll(); await pg.click('#bellBtn'); await pg.waitForTimeout(200); await pg.click('[data-a3="nmap"]'); await pg.waitForTimeout(200);
  ok((await pg.textContent('#ovs')).includes('Ai nhận gì') && (await pg.textContent('#ovs')).includes('Còn 10 phút theo định mức'), 'bảng "Ai nhận gì, qua kênh nào" có nhắc trước hạn');
  await shot('k7_nmap'); await closeAll();
  // 7. Nhân sự: thêm part-time không cần số giờ
  await pg.click('[data-tab="nhansu"]:visible').catch(async () => { await pg.click('#moreBtn'); await pg.click('[data-mtab="nhansu"]'); }); await pg.waitForTimeout(300);
  await pg.fill('#ptName', 'Minh'); await pg.click('[data-a3="addPart"]'); await pg.waitForTimeout(400);
  const mi = M.S.staff.find(s => s.name === 'Minh'); ok(mi && mi.type === 'part' && mi.hours === undefined, 'thêm part-time chỉ cần tên, giờ làm tự khai theo ngày');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'điện thoại không tràn ngang');
  ok(!errs.length, 'không lỗi trang ' + errs.join(' | '));
  await b.close();
  console.log(fail ? fail + ' LỖI' : 'TẤT CẢ ĐẠT'); process.exit(fail ? 1 : 0);
})();
