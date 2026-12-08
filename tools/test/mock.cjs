/* Máy chủ giả lập cho MMH StockFlow (thay Training Hub ▸ RH_StockFlow.gs khi thử bằng Playwright).
   Có trạng thái: lưu đơn / việc / nhân sự / sự kiện trong bộ nhớ, kiểm phiên bản (STALE), mã thử, rid.
   Dùng: const M = require('./mock.cjs')(); await page.route(/script\.google\.com/, M.route); */
module.exports = function (opt) {
  opt = opt || {};
  const S = { codes: {}, logs: [], ver: 0, orders: [], tasks: [], staff: [], events: [], push: [], mails: [], files: [], calls: [], rids: {}, seq: 0, people: opt.people || {} };
  const PIN = opt.pin || 'MMH2026';
  const tabs = { o: 'orders', t: 'tasks', s: 'staff' };
  const J = (s, d) => { try { return typeof s === 'string' ? JSON.parse(s) : (s || d); } catch (e) { return d; } };
  const pinOk = p => String(p.pin || '') === PIN && String(p.who || '').trim();
  const tkWho = tk => S.people[String(tk || '')] || null;   // phiên email giả: { name, mail, role? }
  const scWho = sc => { const c = S.codes[String(sc || '')]; return c && c.on ? c : null; };   // v2.5: mã đăng nhập kho
  function newCode(name, type, reset) {
    const cur = Object.entries(S.codes).find(([k, v]) => v.name === name && v.on);
    if (cur && !reset) return cur[0]; if (cur) cur[1].on = false;
    let c; do { c = String(100000 + Math.floor(Math.random() * 900000)); } while (S.codes[c]);
    S.codes[c] = { name, type: type || 'full', on: true }; return c;
  }
  const codeList = () => Object.entries(S.codes).filter(([k, v]) => v.on).map(([k, v]) => ({ code: k, name: v.name, type: v.type }));
  function boot(p) {
    if (p.since !== undefined && p.since !== '' && +p.since === S.ver) return { ok: true, same: true, ver: S.ver };
    if (p.sc) { const c = scWho(p.sc); if (!c) return { ok: false, code: 'CODE', error: 'Mã không đúng.' };
      const tasks = S.tasks.filter(t => t.who === c.name || t.pair === c.name), ids = new Set(tasks.map(t => t.oid));
      return { ok: true, ver: S.ver, lite: 1, orders: S.orders.filter(o => ids.has(o.id)).map(o => ({ id: o.id, code: o.code, npp: o.npp, due: o.due, units: o.units, lines: o.lines, steps: {}, lite: 1, _ver: o._ver })), tasks, staff: S.staff.filter(x => x.name === c.name), events: S.events.filter(e => e.by === c.name || (e.to || []).includes(c.name)).slice(-60).reverse(), links: {} }; }
    return { ok: true, ver: S.ver, orders: S.orders, tasks: S.tasks, staff: S.staff, events: S.events.slice(-80).reverse(), links: { book: 'https://docs.google.com/spreadsheets/d/x/edit', folder: 'https://drive.google.com/drive/folders/x' }, roles: opt.roles || null };
  }
  function addEv(e, who, role) { e = Object.assign({}, e); e.by = who; e.role = role; e.at = Date.now(); e.seq = ++S.seq; delete e.mail; S.events.push(e); return e.seq; }
  const A = {
    sfCode(p) {
      const me = tkWho(p.tk); if (!me && !(pinOk(p) && ['ql', 'admin', 'hod', 'gd'].includes(p.role))) return { ok: false, code: 'AUTH', error: 'Chỉ Đàm Hà.' };
      if (p.op === 'new') { const c = newCode(p.name, p.type, String(p.reset) === '1'); return { ok: true, code: c, name: p.name, list: codeList() }; }
      if (p.op === 'off') { Object.values(S.codes).forEach(v => { if (v.name === p.name) v.on = false; }); return { ok: true, list: codeList() }; }
      return { ok: true, list: codeList() };
    },
    sfLogin(p) {
      if (p.sc) { const c = scWho(p.sc); return c ? { ok: true, me: { who: c.name, role: 'nv', type: c.type, code: 1 } } : { ok: false, code: 'CODE', error: 'Mã đăng nhập không đúng hoặc đã bị khoá. Hỏi Đàm Hà.' }; }
      const me = tkWho(p.tk);
      if (p.tk && me) return { ok: true, me, mailOk: true, links: boot({}).links };
      if (String(p.pin || '') !== PIN) return { ok: false, code: 'PIN', error: 'Mã thử không đúng.' };
      return { ok: true, mailOk: !p.mail || /@(manimedicalhanoi\.com|mani\.inc)$/i.test(p.mail) };
    },
    sfBoot: boot,
    sfSave(p) {
      const me = tkWho(p.tk), kc = p.sc ? scWho(p.sc) : null;
      if (p.sc && !kc) return { ok: false, code: 'CODE', error: 'Mã không đúng.' };
      if (!me && !kc && !pinOk(p)) return { ok: false, code: 'PIN', error: 'Mã thử không đúng.' };
      if (p.rid && S.rids[p.rid]) return S.rids[p.rid];
      if (kc) { for (const it of J(p.items, [])) { const cur = S[tabs[it.k]].find(x => x.id === it.obj.id);
        if (it.k === 'o' || it.del) return { ok: false, code: 'DENY', error: 'Bạn chỉ cập nhật được việc của mình.' };
        if (it.k === 't' && (!cur || (cur.who !== kc.name && cur.pair !== kc.name) || it.obj.who !== cur.who)) return { ok: false, code: 'DENY', error: 'Việc này không phải của bạn.' };
        if (it.k === 's' && (!cur || cur.name !== kc.name)) return { ok: false, code: 'DENY', error: 'Bạn chỉ khai giờ làm của chính mình.' }; } }
      const items = J(p.items, []), evs = J(p.evs, []), who = kc ? kc.name : me ? (me.who || me.name) : p.who;
      items.forEach(it => { if (it.k !== 't') return; const cur = S.tasks.find(x => x.id === it.obj.id); if ((it.obj.st === 'done' || it.obj.st === 'issue') && (!cur || cur.st !== it.obj.st)) S.logs.push({ who: it.obj.who, st: it.obj.st, id: it.obj.id }); });
      const stale = [];
      items.forEach(it => { const arr = S[tabs[it.k]], cur = arr.find(x => x.id === it.obj.id); if (cur && it.base !== '' && it.base != null && +it.base !== cur._ver) stale.push({ k: it.k, obj: cur }); });
      if (stale.length) return { ok: false, code: 'STALE', error: 'Dữ liệu vừa được người khác cập nhật.', items: stale, ver: S.ver };
      const saved = [];
      items.forEach(it => {
        const arr = S[tabs[it.k]], i = arr.findIndex(x => x.id === it.obj.id);
        if (it.del) { if (i >= 0) arr.splice(i, 1); saved.push({ k: it.k, id: it.obj.id, del: true }); return; }
        const o = Object.assign({}, it.obj); o._ver = i >= 0 ? arr[i]._ver + 1 : 1; o.upd = Date.now(); o.updBy = who;
        if (i >= 0) arr[i] = o; else arr.push(o); saved.push({ k: it.k, obj: o });
      });
      const mails = [];
      evs.forEach(e => { addEv(e, who, p.role); if (e.mail) { S.mails.push({ to: p.mail || (me && me.mail), e }); mails.push('đã xếp hàng gửi'); } });
      S.ver++;
      const out = { ok: true, ver: S.ver, items: saved, mails };
      if (p.rid) S.rids[p.rid] = out;
      return out;
    },
    sfUpload(p) {
      if (!tkWho(p.tk) && !pinOk(p) && !scWho(p.sc)) return { ok: false, code: 'PIN', error: 'Mã thử không đúng.' };
      const id = 'f' + (S.files.length + 1); S.files.push({ id, name: p.name, order: p.order, step: p.step });
      return { ok: true, file: { id, url: 'https://drive.google.com/file/d/' + id, thumb: '', name: p.name, mime: p.mime, folder: 'https://drive.google.com/drive/folders/st', ofolder: 'https://drive.google.com/drive/folders/od' } };
    },
    sfReset(p) {
      if (!tkWho(p.tk) && !pinOk(p)) return { ok: false, code: 'PIN', error: 'Mã thử không đúng.' };
      S.orders = J(p.orders, []).map(o => Object.assign(o, { _ver: 1 })); S.tasks = J(p.tasks, []).map(o => Object.assign(o, { _ver: 1 })); S.staff = J(p.staff, []).map(o => Object.assign(o, { _ver: 1 }));
      S.staff.forEach(x => newCode(x.name, x.type));
      S.events = []; addEv({ k: 'reset', t: 'Đã tạo lại dữ liệu mẫu', to: [] }, p.who, p.role); S.ver++;
      return { ok: true, ver: S.ver, n: S.orders.length + S.tasks.length + S.staff.length };
    },
    sfMaster(p) {
      if (opt.noMaster) return { ok: false, code: 'NOACCESS', error: 'Chưa đọc được tab Master (giả lập).' };
      const m = require('../../data/master.json'); return { ok: true, codes: m.codes, norms: m.norms, at: Date.now(), src: 'Order Processing Tracking ▸ Master (giả lập)' };
    },
    sfHist(p) { const ev = S.events.slice().reverse().filter(e => !p.oid || e.oid === p.oid); return { ok: true, events: (opt.histExtra || []).filter(e => !p.oid || e.oid === p.oid).concat(ev) }; },
    sfPush(p) { S.push.push(p); return { ok: true, on: p.op !== 'off' }; },
    sfTick() { return { ok: true, n: 0 }; }
  };
  function handle(params) {
    const a = params.action; S.calls.push(a);
    const fn = A[a]; if (!fn) return { ok: false, error: 'Không tìm thấy chức năng: ' + a };
    if (opt.fail && opt.fail[a]) return { ok: false, error: 'lỗi giả lập' };
    return fn(params);
  }
  async function route(r) {
    const req = r.request(), u = new URL(req.url());
    let p = Object.fromEntries(u.searchParams);
    if (req.method() === 'POST') { const b = new URLSearchParams(req.postData() || ''); p = Object.assign(p, { action: b.get('action') }, J(b.get('payload'), {})); }
    const out = handle(p);
    if (opt.lag) await new Promise(res => setTimeout(res, opt.lag));
    const cb = p.callback;
    await r.fulfill({ status: 200, contentType: cb ? 'application/javascript' : 'application/json', headers: { 'access-control-allow-origin': '*' }, body: cb ? cb + '(' + JSON.stringify(out) + ')' : JSON.stringify(out) });
  }
  return { S, route, handle };
};
