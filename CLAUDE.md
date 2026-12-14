# MMH StockFlow — quy tắc cho Claude

Kho CÔNG KHAI (GitHub Pages từ `main`, https://manimedicalhanoi.github.io/MMH-StockFlow/). Người dùng là nhân sự MANI Medical Hanoi — **trả lời bằng tiếng Việt**.
App theo dõi xử lý đơn hàng Back office theo **MMHSOP_002** (PO ⇒ kiểm tồn ⇒ Đàm Hà xác nhận ngày giao ≤ 30 phút ⇒ Đàm Việt gửi xác nhận + PI cho NPP ≤ 3 giờ
⇒ NPP chốt ⇒ kho lấy hàng · dán tem · kiểm đóng thùng ⇒ Kế toán xác nhận đủ tiền ⇒ hải quan (đơn xuất khẩu) ⇒ giao hàng ⇒ Kế toán xuất HĐ VAT trong ngày giao).
Đang là **bản thử** (dữ liệu thử riêng, không đụng file thật của Đàm Hà / Đàm Việt). Chuyển từ `MMH-FY67-Turnover/stockflow/` sang kho này ngày 07/12/2026 (chỗ cũ là trang tự chuyển).

- App 1 file `index.html` + `sw.js` + `manifest.webmanifest` + `icons/`. Vá theo lớp hoặc sửa thẳng, giữ phong cách Style M (Aptos, navy `#2C4A5E`, không emoji).
- Máy chủ: Training Hub ▸ `backends/training/RH_StockFlow.gs` ở kho riêng tư `ManiMedicalHanoi/mmh-backend` (action `sf*`), thông báo đẩy `tools/push/sf-push.mjs` + workflow `sf-push.yml`.
  Sửa backend ⇒ PR ở kho đó, gộp TRƯỚC, đợi Deploy xanh rồi mới gộp app. `script.google.com` bị chặn trong môi trường Claude ⇒ thử bằng máy chủ giả lập.
- **2 cách vào**: email công ty (phiên Training Hub `localStorage.mmh_tk`, dùng chung Report Hub / CRM; vai theo tab THAM GIA, Admin phân vai ở mục **Người thử**; người thật không đổi vai được)
  và **mã thử** (một người đóng mọi vai, đổi vai bằng nút tên). Lệnh gọi máy chủ dùng `auth({...})` (tự gắn `tk` / `pin` / `who` / `role`).
- **Mức thông báo** (`LV` trong index.html, máy chủ giữ `lv`): 2 = việc người nhận phải làm ngay (chuông, đẩy ra màn hình khoá, email người thật) · 1 = cập nhật (đẩy, không chuông)
  · 0 = chỉ ghi hộp thông báo (bấm nhận, bắt đầu, tích thùng…). Sự kiện mới ⇒ thêm vào `LV`. Ngoài 7:00–20:00 máy chủ chỉ đẩy mức 2.
- **Giờ làm việc** cho hạn 30 phút (P2-02) và 3 giờ (P2-03): 8:15–12:00, 13:00–17:00, nghỉ Chủ nhật (`workMins` app = `sfWorkMins_` máy chủ — sửa 1 nơi chép nơi kia).
  Máy chủ tự nhắc / leo thang (`sfTick_` trong hwWarm 5 phút): ngày giao 20 / 30 phút, phản hồi NPP 2 / 3 giờ, sắp giao chưa có tiền, giao hôm nay chưa đóng thùng, đã giao chưa HĐ VAT, việc chưa nhận 15 phút, tổng hợp 17:15 cho GĐ / HOD.
- Đổi file ⇒ tăng `VERSION` (index.html) và `V` trong `sw.js` khi đổi quy tắc lưu đệm.
- Kiểm thử (Playwright có sẵn): `python3 -m http.server 8792` ở gốc kho, rồi
  `NODE_PATH=$(npm root -g) node tools/test/flow.cjs` (trọn luồng 1 đơn) · `tools/test/real.cjs` (đăng nhập email, phân vai) · `tools/test/cap.cjs <thư mục> [vai…]` (ảnh 1440 + iPhone, giờ cố định 10:20 VN).
  Máy chủ giả lập có trạng thái: `tools/test/mock.cjs`. Lệnh máy chủ mới ⇒ thêm vào mock.
- Không đưa email nhân sự, số liệu đơn hàng thật vào kho này.
- **v2.1 (08/12/2026, người dùng rà bản thử)** — làm đúng theo file "Order Processing Tracking" của Đàm Hà (mmh-backend `order-ha`):
  - **Dòng hàng theo mã hàng**: mã · SL (cái) · thùng số, đối chiếu tab **Master** (máy chủ `sfMaster`, dự phòng `data/master.json` — chép lại khi Master đổi). Thời gian = SL × định mức phút / cái theo nhóm hàng × công đoạn
    (nhóm có định mức mà thiếu "Dán tem" ⇒ không dán tem; thiếu số khác ⇒ trung vị). Đơn lưu `units` (thùng × nhóm hàng), việc lưu `units` [[đơn vị, phần]].
  - **Giờ làm từ–đến** (`staff.avail[ngày] = {s:[[từ,đến]…], conf, ack}`, nghỉ trưa 12:00–13:00 tự trừ), tự khai trước tối đa 3 ngày làm việc hoặc đầu ngày; không còn "cả ngày / sáng / chiều / part-time 4 giờ". Đổi giờ ⇒ Đàm Hà chuông mức 2 + thẻ Cần làm; gửi phân việc ⇒ `ack`.
  - **Phân việc tự động** `planDay` = port `phanviec.gs` (giữ người đang làm dở / việc chuyển từ hôm trước, ưu tiên đơn dở ⇒ hạn sớm ⇒ đơn lớn, làm trọn đơn, tách việc, lấy hàng xong mới dán tem, kiểm cặp 2 người, giờ trống < 30 phút không nhận) + `fitPlan` (việc không kịp trong giờ ⇒ đổi người cặp hoặc để ngày sau).
    Người vừa giảm giờ / vắng ⇒ việc chưa bắt đầu được chia lại. **Lịch giờ** `sched` / `schedAll`: xếp việc sẵn sàng sớm nhất trước, khâu sau chờ khâu trước cùng thùng, việc chưa xong hôm trước tự sang hôm nay từ 8:15, thời gian làm tính theo giờ làm việc (`worked`).
  - **Sự cố**: dừng đồng hồ, trả giờ ⇒ Đàm Hà (Đã xử lý · Giao người khác · Cần NPP đồng ý) ⇒ Đàm Việt (NPP đồng ý · NPP đổi ngày giao ⇒ xác nhận lại ngày giao).
  - **Toàn cảnh** = bảng theo chặng (mỗi đơn 1 thẻ), **hành trình đơn** toàn màn hình (gộp tiến trình + sơ đồ + người phụ trách; bỏ chữ SOP trên giao diện). Lớp trạng thái dùng `s-done` / `s-act` / `s-lock` (`.act` / `.done` đã dùng ở bản cũ).
  - Kiểm thử thêm `tools/test/kho.cjs` (giờ làm, chia lại, sự cố, việc chuyển ngày).

- **v2.2 (08/12/2026, người dùng: lịch sử, thông báo ra ngoài, chuông trước hạn)**: Toàn cảnh ▸ **Lịch sử** (`vHist`, máy chủ `sfHist`: mọi bước hoàn thành + sự cố, lọc theo loại); hành trình đơn có nhật ký đầy đủ + mục "Sự cố của đơn".
  Chuông ▸ **Ai nhận gì · qua kênh nào** (`NMAP`: bước ⇒ người nhận ⇒ chuông / đẩy / email ⇒ nhắc & cảnh báo). Nhắc trên máy (`localAlarms`, 20 giây / lần): đến giờ bắt đầu, việc còn ≤ 10 phút (nút **+15 phút** ⇒ `tAct more`).
  Thông báo đẩy có nút "Xin thêm 15 phút" / "Mở việc" (`sw.js`, link `#t=<việc>[:more]`), số trên biểu tượng app (`appBadge`). Widget màn hình chính KHÔNG có với web app.

- **v2.5 (08/12/2026, người dùng: quỹ thời gian kho + mã đăng nhập kho)** — máy chủ `RH_StockFlow.gs` v1.4 + `RH_StockFlowKho.gs` (mmh-backend):
  - **Mã đăng nhập kho**: Đàm Hà thêm người (Chính thức · Part-time · Nhân sự MMH hỗ trợ — `staff.type` full | part | help) ⇒ cấp mã 6 số (`sfCode` op list | new | off, tab ẩn **MÃ KHO**).
    Người vào bằng mã (`P.mode="code"`, `P.sc`, `auth()` gửi `sc`) chỉ thấy Việc của tôi + Giờ làm; máy chủ chỉ trả việc của họ (`sfkBoot_`) và chỉ nhận lệnh sửa việc / giờ làm của chính họ (`sfkCheck_` ⇒ `DENY`).
  - **Giờ làm gửi Đàm Hà XÁC NHẬN** (không phải phê duyệt): `avail[ngày] = {s, st: "wait" | "ok", req, conf, by, ok, okBy, leave: "day" | "part", note}`; khai / báo nghỉ trước 10 ngày làm việc, gửi nhiều ngày 1 lần (`hSave`).
    Đàm Hà đặt thay = đã xác nhận; Quỹ giờ ▸ "Giờ làm chờ bạn xác nhận" (`hConfirm`). Máy chủ nhắc Đàm Hà khi chờ > 30 phút làm việc.
  - **Quỹ giờ** (tab `quy`, `vQuy`): giờ làm − **quỹ việc khác** (chính thức 60 phút / ngày, chia theo giờ làm, sửa từng người ở Nhân sự; part-time / hỗ trợ 0) = giờ cho đơn hàng;
    ô "Dùng quỹ việc khác" theo ngày (`P.rsvUse`, chỉ trên máy Đàm Hà). Từng người: thanh xong / đang làm / chờ / mới giao / việc khác / trống. **Dừng giao việc** (`staff.stop[ngày]` = giờ dừng ⇒ cắt khung giờ, phần còn lại bỏ khỏi quỹ);
    người hỗ trợ xong việc bấm "Xong việc hỗ trợ" (không tính giờ dư). **Dự báo 7 ngày** (`forecast`): giờ làm cộng dồn so với thời gian đóng gói còn lại của đơn đến hạn (`needMins`, kiểm cặp × 2) ⇒ Đủ / Sát / Thiếu, cảnh báo ở Cần làm (`fcAlert`) với cách bù.
  - **Phân việc**: tích chọn từng dòng đề xuất (`n.off`), kéo khối đề xuất sang hàng người khác (`movePlan`, máy tính), giờ trống từng người sau khi phân.
  - **Nhật ký việc kho**: máy chủ ghi tab **NHẬT KÝ VIỆC KHO** mỗi khi việc xong / báo sự cố (`sfkLog_`); Thống kê ▸ Việc kho đã hoàn thành (`doneLog`, link `D.links.log`).
  - Lớp `.seg` đã dùng cho thanh tiến độ ⇒ nút chọn nhóm dùng `.pick`. Kiểm thử thêm `tools/test/quy.cjs`.

- **v2.6 (09/12/2026, người dùng: "giao diện trực quan, sinh động, hoạt ảnh hướng dẫn từng bước, hình 3D cùng style, intro ấn tượng, đồng hồ về 0 thì rung + reo to, hoàn thành / tin mới có chuông")** — lớp hoạt ảnh riêng `motion.js` + `motion.css` (SVG + CSS, KHÔNG thư viện ngoài, KHÔNG đổi logic SOP; app gọi qua `window.FX`, thiếu file thì app chạy như cũ):
  - **15 cảnh 3D** `SC` (po · ton · ngay · pi · chot · lay · tem · kiem · tt · hq · giao · vat · issue · assign · hours; `avail`/`behind` dùng lại) — khối dựng chung `box3` / `carton` / `prod` / `paper` / `truck` / `shelf`… + gradient chung (`#fxdefs`, chèn 1 lần vào body). Mỗi cảnh 8 giây, 4 nhịp 2 giây khớp 4 câu hướng dẫn `G[k].c` + quy tắc `G[k].r` (lời quy tắc lấy đúng SOP: 30 phút, 3 giờ, đủ tiền mới giao, HĐ VAT trong ngày giao…).
    Mọi cảnh dùng chung đồng hồ `--ph` = −(giờ hiện tại mod 8 giây) ⇒ app vẽ lại (poll 4 giây, 30 giây) không làm cảnh giật về đầu. Chỉ transform / opacity. Lớp nhịp: `in1–4` · `pop1–4` · `o1–4` · `dr1–4` (nét vẽ, cần `pathLength="1"`) · `tap1–4`; keyframe nào chỉ đặt opacity ở 100% phải đặt `opacity:1` ở các mốc trước (không thì mờ dần cả vòng).
    Không có animation / "giảm chuyển động" ⇒ khung cuối đủ chi tiết. Thử từng cảnh ở 4 nhịp: `tools/test/scenes.html#po,ton,…` (qua http.server).
  - Chỗ dùng: khung "Việc của bạn ở đơn này" (`box(title,inner,sla,k)` ⇒ `FX.art(k)`: cảnh + 4 vạch nhịp + câu đang làm + nút **Xem cách làm**), thẻ việc đang làm / việc tiếp theo của nhân viên kho (`.runart`), hình nhỏ trên thẻ Cần làm (`FX.glyph`), **Dòng chảy đơn hàng** (`FX.flow`, 5 chặng như Toàn cảnh `COLS`/`colOf`, băng chuyền chạy), nút **Cách làm** `#fxBtn` ⇒ `FX.gallery` (thư viện theo chặng, bước của mình viền xanh) ⇒ `FX.player` (cảnh lớn, 4 nhịp bấm được, Trước / Sau, Tạm dừng, phím ← → Esc).
  - **Màn mở đầu** `FX.intro()` ~4 giây, 1 lần / lượt mở app (`sessionStorage.sf_intro`), chạm / phím để bỏ qua; Playwright (`navigator.webdriver`) tự bỏ qua trừ khi URL có `?intro=1`. Xem lại: Cách làm ▸ Xem lại phần mở đầu.
  - **Hoàn thành bước** (`doAct` bọc `doAct0`: bước nào vừa chuyển xong ⇒ `FX.done` dấu tích + pháo giấy + nhạc, ghi "Tiếp theo: bước · người"; `finishTask` cũng gọi). Tin mới: mức 2 giữ chuông `ting`, mức 1 thêm âm "ding-dong" nhỏ, nút chuông lắc (`FX.ping`); mức 0 vẫn im.
  - **Chuông reo** `FX.Alarm` (âm to, rung, thanh đỏ trên cùng, reo 1,5 giây / lần tới khi bấm **Tắt chuông**, tối đa 3 phút; đã tắt nhớ ở `localStorage.sf_alarm_off` theo khoá): việc đang làm về 0 (`run|<việc>|<định mức>` ⇒ xin thêm 15 phút thì định mức đổi, về 0 lần nữa lại reo; nút +15 phút · Báo sự cố) và hạn KPI của văn phòng vừa quá (`sla|…`, kiểu "warn", nút Mở đơn; GĐ / HOD không reo).
    Đồng hồ 3D `#runClockIco` lắc nhẹ khi còn ≤ 5 phút, lắc mạnh khi quá giờ. Trình duyệt chỉ phát âm thanh sau 1 lần chạm ⇒ thanh chuông nhắc "Chạm vào màn hình để bật âm thanh".
  - Đổi motion.* ⇒ tăng `?v=` ở index.html. Cảnh / lời hướng dẫn mới ⇒ thêm vào `SC` + `G` (+ `PHASES` nếu hiện ở thư viện).
  - Lời trên giao diện (người dùng 09/12/2026): ngắn, dùng đúng tên bước như app (Tiếp nhận PO, Kiểm tồn kho, Xác nhận ngày giao, Gửi xác nhận + PI cho NPP, NPP chốt đơn, Lấy hàng, Dán tem, đóng gói, Kiểm, đóng thùng, Xác nhận thanh toán, Thủ tục hải quan, Giao hàng, Xuất HĐ VAT);
    KHÔNG ghi "theo SOP / MMHSOP_002", mã KPI hay câu giải thích dài trên màn hình. Mỗi nhịp ≤ ~6 chữ, mục "Lưu ý" 1 câu.

- **v2.7 (09/12/2026, người dùng: "nhân viên không cần hướng dẫn cách làm; quản lý cần thấy mọi đơn đang ở bước nào, còn bao lâu tới hạn; không dùng chữ kiểu dòng chảy đơn hàng")**:
  - BỎ: khung hoạt ảnh + "Xem cách làm" trong "Việc của bạn" và thẻ việc kho, nút "Cách làm" (thư viện), băng "Dòng chảy đơn hàng", hình nhỏ trên thẻ Cần làm. `motion.js` vẫn giữ cảnh, màn mở đầu, chuông, hiệu ứng hoàn thành.
  - Mục `tong` = **Trạng thái** (GĐ / HOD: mục đầu tiên). `vTong` = danh sách: ô lọc (Đang xử lý · Quá hạn · Đến hạn ≤ 1 giờ · Giao hôm nay · Sự cố · Tất cả), "Số đơn theo bước" (12 bước, bấm để lọc `UI.sk`),
    mỗi đơn 1 dòng `sRow`: đơn · thanh 12 bước `trk` (xong / đang ở bước này / chờ song song / chưa tới) · cảnh 3D CHỈ của bước hiện tại (`FX.scene`, chưa phân việc ⇒ cảnh phân việc) + người làm + **hạn của bước** `dueTag`.
    Xếp: quá hạn ⇒ sắp hạn ⇒ ngày giao. "Theo chặng" = bảng cũ (`vBoard`, `UI.tv`), "Lịch sử" như cũ.
  - **Hạn của bước** `stepDue` (dùng chung danh sách, thẻ Cần làm, chuông): PO / Tồn / PI = nhận PO + 180 phút làm việc · Ngày giao = lúc xin + 30 phút làm việc (`workAdd` cộng phút làm việc, cùng khung giờ `workMins`)
    · Lấy / Dán tem / Kiểm = 13:30 ngày giao · Thanh toán / Hải quan / Giao = 17:00 ngày giao · HĐ VAT = 17:00 ngày đã giao · NPP chốt = không hạn (ghi "Chờ NPP · bao lâu"). Số "Còn …" tự chạy 15 giây / lần (`[data-dat]`).
    Nhắc: còn 30 phút ⇒ chuông nhẹ + thẻ (1 lần); quá hạn ⇒ `FX.Alarm` kiểu cảnh báo (GĐ / HOD không reo). Thanh chuông nằm dưới thanh trên cùng (không che nút).
- **v2.8 (10/12/2026, người dùng: "bấm từng nút phải ra danh sách tương ứng; vấn đề ở đâu, trạng thái ở đâu hiện luôn; hoạt ảnh rõ")**: Trạng thái = ô lọc (thêm **Có vấn đề**) ⇒ **5 chặng** `STG` (Nhận đơn · Chốt với NPP · Chuẩn bị hàng · Chờ giao · Đã giao, mỗi ô có cảnh 3D chạy, số đơn, số quá hạn; bấm ⇒ `UI.stg`)
  ⇒ các bước của chặng đó (bấm ⇒ `UI.sk`) ⇒ tiêu đề danh sách `#slh` "Chặng · bước · n đơn" + Bỏ lọc, tự cuộn tới danh sách (`stJump`). Mỗi dòng có hàng **vấn đề** `probs()` (sự cố, quá hạn bước, quá ngày giao, đóng thùng chưa đủ tiền, thiếu tiền, chưa phân việc, thiếu hàng, NPP chưa chốt > 2 giờ, chờ thông quan).
  `FX.flow` (băng "Dòng chảy đơn hàng") đã xoá khỏi motion.js — không dùng lại cụm từ này.
- **v2.9 (09/12/2026, người dùng: "Thống kê, Hồ sơ, Đơn hàng đơn điệu; không dùng chữ kiểu điểm P2-01; chữ bị xuống dòng xấu")**: `vThongKe` = chọn kỳ (`data-tkp` today · 7 · m · fy) ⇒ 4 ô số (`tkTile`)
  ⇒ **Đúng hạn** (4 thẻ: xác nhận ngày giao 30 phút · phản hồi NPP 3 giờ · giao hàng đúng / sớm · HĐ VAT trong ngày giao; điện thoại: số % trên, tên dưới) ⇒ giao hàng theo tháng (thanh sớm / đúng / trễ + %)
  ⇒ việc kho theo người (định mức · thực tế · nhanh / chậm) ⇒ đơn đã giao gần đây. `vHoSo` = thẻ từng đơn, chip chứng từ từng bước (có · thiếu · chờ), ảnh kho, tìm `#hsQ`, lọc thiếu chứng từ `data-hf="miss"`.
  `vDon` = ô số (cần tôi xử lý · đang xử lý · đã giao · tất cả) + tìm `#donQ` + dòng `sRow` (cùng kiểu Trạng thái). KHÔNG hiện mã KPI (P2-0x) ở bất kỳ chữ nào trên giao diện.
  Lớp bọc Thống kê là `.tkv` (`.tk` đã dùng cho dòng thời gian). Nhãn ngắn (`.tag`, `.chip`, `.sstep`) không xuống dòng; ô vấn đề `.pb` được xuống dòng (chữ sự cố dài).
- **v3.0 (09/12/2026, người dùng gửi skill mmh-email: "quản lý soạn email yêu cầu hoàn thành / kiểm tra trong bao lâu, tiếng Anh formal, có ảnh chụp giải trình")**: hành trình đơn ▸ nút **Email yêu cầu** `[data-mailo]`
  (chỉ `emCan()`: admin · gd · hod · ql; không có ở mã đăng nhập kho) ⇒ `mailView` (`UI.mail`): loại yêu cầu Hoàn thành · Kiểm tra · Giải trình (cập nhật + nêu lý do chậm), bước (bước đang chờ + song song), gửi tới (người đang làm bước / người phụ trách vai trò),
  CC, lời chào ("Dear <tên không dấu> san,"), hạn (hạn của bước · 30 / 60 / 120 phút làm việc · 17:00 hôm nay · 12:00 ngày làm việc kế · tự chọn), ghi thêm, người gửi + chức danh (nhớ `sf_mail_sig`).
  Thư theo khung skill mmh-email (`emBuild`: Aptos 11 pt, 700 px, mục CHỮ HOA đánh số, bảng viền #BFBFBF, ≤ 2 chỗ in đậm): câu mở = việc cần + hạn + bối cảnh trễ · 1 Order status (ô số + ảnh) · bảng thông tin · Open issues · Requested action (Action · Owner · Due) · Documents on file (link Drive) · Best regards.
  Ảnh `emSnap` = canvas 640 px × 2 vẽ lại thẻ đơn (thanh bước, khoanh đỏ bước đang chờ + ô hạn, vấn đề). Tên bước / vấn đề tiếng Anh: `EM_STEP`, `EM_ISS`, `emIssues` (bước / vấn đề mới ⇒ thêm bản tiếng Anh).
  Không tự gửi: **Tải .eml** (`emEml`, MIME tự dựng, ảnh `cid:status@mmh`, X-Unsent ⇒ Outlook mở thành thư nháp) · **Chép thư** (ClipboardItem text/html, ảnh data URI) · **Mở Gmail** (chép + mở thư mới có tiêu đề).
  App không giữ email nhân sự ⇒ To / CC chỉ có tên, người gửi tự điền địa chỉ.
- **v3.1 (09/12/2026, người dùng: "Thống kê cần hoạt ảnh thay vì box đơn điệu; ô trạng thái cần biểu tượng; chọn thời gian gọn, mặc định tuần này; không dùng chữ chặng")**: `FX.badge(k)` (motion.js, lớp `.fxb` trong motion.css) = biểu tượng động 3D cùng chất liệu cảnh,
  lặp liên tục: neworder (giấy PO rơi vào khay) · proc (bánh răng xoay) · deliv (xe tải chạy) · wh (thùng trên băng chuyền) · late (đồng hồ rung) · soon (đồng hồ cát) · issue (tam giác cảnh báo) · today (lịch + xe) · all (chồng thùng)
  · ngay · pi · vat · docs · miss · person · money. Gắn ở ô số Thống kê (`tkTile(..., bk)`), thẻ Đúng hạn, ô lọc Trạng thái + Đơn hàng (`tile(..., bk)`, lớp `.hb`), Hồ sơ. Ô số mới ⇒ chọn 1 badge (thêm mới vào `BD` nếu chưa có).
  Thống kê: bộ chọn thời gian 1 nút `.tkpb` (mặc định **Tuần này**, thứ Hai → Chủ nhật) ⇒ khung `.tkpm`: Tuần này · Tuần trước · Tháng này · Tháng trước · Năm tài chính này + chọn tháng · chọn năm tài chính · từ ngày đến ngày
  (`UI.tkp` = w | lw | m | lm | fy | mon:yyyy-mm | fyy:yyyy | rng:a|b; `tkRange` trả from · to). Nút xem bảng của Trạng thái đổi "Theo chặng" ⇒ **"Theo trạng thái"**; không dùng chữ "chặng" trên giao diện.

- **v3.2 (14/12/2026, người dùng: "bỏ lằng nhằng set mật khẩu; mỗi máy chỉ nhập code 6 số 1 lần, sau tự nhớ")**: đăng nhập email công ty = email ⇒ **Gửi mã đăng nhập** (Training Hub `rhAuthStart`) ⇒ mã 6 số (`rhAuthVerify`, đủ 6 số tự gửi; Gửi lại mã có đếm ngược · Đổi email). Bỏ ô mật khẩu + lưu mật khẩu trình duyệt (không gọi `rhAuthPw` nữa).
  Phiên `mmh_tk` nay lưu **JSON `{tk, exp, user, at}`** như Report Hub / CRM / Tender Map (trước app lưu chuỗi tk trơn ⇒ không dùng chung được); `TK()` đọc cả 2 dạng. Máy chủ cấp phiên 365 ngày. Mã thử (`pin`) và mã kho (`sc`) không đổi. `tools/test/real.cjs` kiểm luồng mã 6 số.
