# FRL Lịch tuần — bản không cần đăng nhập (GitHub Pages + Google Sheet)

**Đang chạy:** https://petrodollar666-2.github.io/frl-lich-tuan/ · repo `petrodollar666-2/frl-lich-tuan` · Apps Script project `1bz9oAP08O7HsH3ZpVKS7A30gCpANo8LHwElp-wwrbCwEXrLOTVzRXjOY` (standalone, đọc Sheet qua SHEET_ID). Cập nhật trang: sửa file rồi `git commit` + `git push` trong thư mục này.

Bản này thay cho artifact Claude (artifact cũ vẫn giữ để dự phòng). Ai có link đều **xem** được. Muốn **sửa / tick người tham dự / bấm chọn lịch quan trọng** thì nhập **mã Lab** một lần trên mỗi máy.

## Các file

| File | Dùng để |
|---|---|
| `/Users/justindinh/FRL-lich-tuan/github-pages/index.html` | Trang lịch (3 tab, giống v40), phiên bản `v41` |
| `/Users/justindinh/FRL-lich-tuan/github-pages/backend.js` | Lớp dữ liệu. **Dán URL web app vào dòng `window.API_URL = ...`** |
| `/Users/justindinh/FRL-lich-tuan/github-pages/apps-script/Code.gs` | Máy chủ dữ liệu (dán vào Apps Script) |
| `/Users/justindinh/FRL-lich-tuan/github-pages/seed/seed-all.json` | Dữ liệu tuần 07–13/12/2026 (lấy từ artifact lúc 9/12) để nạp lần đầu |
| `/Users/justindinh/FRL-lich-tuan/github-pages/seed/make_seed.py` | Gộp `current.json`, `events.json`, `events_full.json`, `flags.json` thành `seed-all.json` |
| `/Users/justindinh/FRL-lich-tuan/github-pages/tools_build_index.py` | Tạo lại `index.html` từ `lich-tuan-artifact.html` nếu sửa bản gốc |

Google Sheet đã tạo sẵn (nick paparazzi4work, thư mục My Drive/01_Nghiên cứu, chỉ mình bạn xem):
https://docs.google.com/spreadsheets/d/1MgxoshLYcZW-XIv1lHdeF-fl_E65SwYB8uzAbEIGIRk/edit

---

## Bước 1 — Cài máy chủ dữ liệu (Apps Script), ~5 phút

1. Mở Sheet trên (đăng nhập **paparazzi4work**). Menu **Tiện ích mở rộng → Apps Script**.
2. Xoá nội dung `Code.gs` mặc định, dán toàn bộ file `apps-script/Code.gs`. Bấm 💾 Lưu.
3. Ở thanh trên chọn hàm **`setup`** → **Chạy**. Google hỏi quyền → chọn nick paparazzi4work → *Advanced / Nâng cao* → *Go to … (unsafe)* → **Allow**. (Đây là script của chính bạn nên cảnh báo này bình thường.)
4. **Đặt mã:** biểu tượng ⚙️ *Project Settings* → cuối trang *Script properties* → sửa:
   - `LAB_PIN` = mã chung cho cả Lab (ví dụ `frl2026`)
   - `OWNER_PIN` = mã riêng của bạn (khác mã Lab; có thêm nút “📥 Tuần mới”)
5. **Deploy → New deployment** → ⚙️ chọn loại **Web app**:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   - Bấm **Deploy** → copy **Web app URL** (dạng `https://script.google.com/macros/s/…/exec`).
6. Mở `backend.js`, thay `PASTE_WEB_APP_URL_HERE` bằng URL vừa copy.

> Sửa `Code.gs` về sau: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (giữ nguyên URL). Đừng tạo “New deployment” vì sẽ ra URL mới.

## Bước 2 — Đưa trang lên GitHub Pages (miễn phí)

1. Tạo tài khoản tại https://github.com (nếu chưa có).
2. Góc phải **+ → New repository**: tên ví dụ `frl-lich-tuan`, chọn **Public**, bấm **Create repository**.
3. Trong repo mới: **Add file → Upload files** → kéo thả **toàn bộ nội dung** thư mục `/Users/justindinh/FRL-lich-tuan/github-pages/` (gồm `index.html`, `backend.js`, thư mục `seed/`; thư mục `apps-script/` có thể bỏ) → **Commit changes**.
4. **Settings → Pages** → *Source*: **Deploy from a branch**, *Branch*: **main** / **(root)** → **Save**.
5. Chờ 1–2 phút, link sẽ là `https://<tên-github>.github.io/frl-lich-tuan/`. Gửi link này cho Lab.

## Bước 3 — Nạp dữ liệu lần đầu

1. Mở link trang → bấm **🔑 Nhập mã Lab để sửa** → nhập **OWNER_PIN** → nhập tên của bạn.
2. Bấm **📥 Tuần mới** → chọn file `seed/seed-all.json` → **Nạp tuần mới**. Trang tải lại, có lịch tuần 07–13/12.

## Hằng tuần (chiều Chủ nhật)

Cách nhanh: chuẩn bị 4 file `current.json`, `events.json`, `events_full.json`, `flags.json` của tuần mới trong `seed/` (như trước vẫn nhờ Claude làm), chạy

```bash
python3 /Users/justindinh/FRL-lich-tuan/github-pages/seed/make_seed.py
```

rồi trên trang bấm **📥 Tuần mới** → chọn `seed-all.json`. Không cần đẩy lại lên GitHub (dữ liệu nằm trong Sheet).

Muốn chỉ sửa vài ô thì dùng **✏️ Sửa lịch** ngay trên trang.

## Mã Lab

- Mỗi máy nhập mã **1 lần** (lưu trong trình duyệt). Trên **máy công cộng**: dùng xong bấm nút **🔓 … · Thoát**.
- **Đổi mã**: Apps Script → ⚙️ Project Settings → Script properties → sửa `LAB_PIN` → Save (không cần deploy lại). Máy nào còn mã cũ sẽ được báo nhập lại khi lưu.
- Ai có link đều **xem** được lịch (đã chấp nhận). Không có lịch sử sửa theo từng người; dòng trạng thái hiện “cập nhật bởi <tên tự nhập>”. Bản cũ có thể khôi phục qua *Tệp → Nhật ký phiên bản* của Sheet.

## Thử trên máy không cần Google

```bash
cd /Users/justindinh/FRL-lich-tuan/github-pages && python3 -m http.server 8765
```

Mở `http://localhost:8765/?mock=1` — mã Lab giả `1234`, mã chủ giả `9999`; dữ liệu giả nằm trong trình duyệt.

## Ghi chú kỹ thuật

- Trang tự làm mới 30 giây/lần khi đang mở (thay cho cập nhật tức thời của artifact).
- Chống ghi đè: trước khi lưu, trang so `at` của bản trên máy chủ với bản mình đã mở; nếu có người sửa sau đó thì hỏi “ghi đè / tải bản mới” như bản cũ. Máy chủ cũng tự kiểm `at` nếu không có `force`.
- Mỗi lần phát hành trang mới tăng `window.VER` (`v41`, `v42`, …) trong `index.html`.
