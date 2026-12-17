# LED Music Web — điều khiển đèn LED nháy theo nhạc qua Bluetooth

Trang web (React + Vite + Tailwind) điều khiển mạch ESP32 `testingled.ino` bằng **Web Bluetooth** — không cần cài app, mở trình duyệt là dùng.

## Tính năng
- Kết nối BLE tới đèn tên `LED-Music-ESP32`, tự kết nối lại khi rớt.
- Bật/tắt, chọn nguồn âm (Tự động / Mic / Jack 3.5 / Tắt nhạc).
- Chọn hiệu ứng nhạc và hiệu ứng nghỉ, xem phổ 16 dải + VU L/R + nhịp trực tiếp.
- Độ sáng, tốc độ, độ nhạy, khuếch đại, phản hồi, hướng chạy, tự đổi hiệu ứng, còi.
- EQ Bass / Mid / Treble (0.00x – 3.00x) + nút đặt lại.
- Bảng màu, màu tự chọn, chế độ màu của "Cột bass cầu vồng" (dải màu, số vùng, độ hòa).
- Cài đặt nâng cao: số thanh, LED mỗi thanh, Thẳng/Zigzag, LED số 1 ở trên/dưới, số chân DATA (1/2/4/8).
- Đổi Wi-Fi cho đèn, xem trạng thái (FPS, RAM, Wi-Fi, IP), console gửi lệnh thô.
- Chế độ giả lập để thử giao diện không cần đèn: thêm `?mock=1` vào cuối địa chỉ.

## Trình duyệt hỗ trợ
| Thiết bị | Trình duyệt |
|---|---|
| Android | Chrome, Edge |
| Windows / macOS / Linux | Chrome, Edge, Opera |
| iPhone / iPad | **Bluefy** (App Store) — Safari/Chrome trên iOS không có Web Bluetooth |

Trang phải chạy qua **HTTPS** (GitHub Pages đã có sẵn) hoặc `http://localhost`.

## Firmware
- Mở `testingled.ino`, giữ `#define ENABLE_BLE 1`.
- Arduino IDE → **Tools → Partition Scheme → "Huge APP (3MB No OTA/1MB SPIFFS)"** (bắt buộc, bản mặc định không đủ chỗ cho BLE + Wi-Fi).
- Trang web Wi-Fi cũ của mạch vẫn dùng song song được.

## Đưa lên GitHub Pages
1. Tạo repo mới trên GitHub (ví dụ `led-music-web`).
2. Đưa **toàn bộ nội dung thư mục này** lên repo (kể cả thư mục ẩn `.github`):
   - Có git: `git init` → `git add .` → `git commit -m "init"` → `git branch -M main` → `git remote add origin https://github.com/<tên>/led-music-web.git` → `git push -u origin main`.
   - Không có git: dùng **GitHub Desktop**, hoặc trên web chọn *Add file → Upload files* và kéo thả cả thư mục (lưu ý phải có file `.github/workflows/deploy.yml`; nếu kéo thả bị thiếu thì tạo file đó bằng *Add file → Create new file* rồi dán nội dung vào).
   - **Không** đưa thư mục `node_modules` / `dist` lên.
3. Repo → **Settings → Pages → Build and deployment → Source: "GitHub Actions"**.
4. Vào tab **Actions** đợi workflow chạy xong (≈1 phút). Trang sẽ ở: `https://<tên>.github.io/led-music-web/`

Mỗi lần push lên nhánh `main` trang sẽ tự build lại.

## Chạy thử trên máy
Cần Node.js 20+:
```
npm install
npm run dev
```
Mở `http://localhost:5173/?mock=1` để thử không cần đèn.

## Giao thức BLE (cho ai muốn tự viết app)
- Service: `7a1e0001-3c4d-4b8e-9f10-6c3a2b1d0e01`
- RX `7a1e0002-…` (WRITE): mỗi lệnh một dòng `k=v&k=v` (URL-encode), kết thúc `\n`.
- TX `7a1e0003-…` (NOTIFY): JSON, mỗi gói kết thúc `\n` (có thể bị chia nhỏ theo MTU).

| Lệnh | Ý nghĩa |
|---|---|
| `get=status` / `get=info` | Đọc trạng thái / danh sách hiệu ứng, bảng màu |
| `power=0/1`, `src=0..3`, `meff=n`, `ieff=n` | Nguồn, nguồn âm, hiệu ứng |
| `bright`, `speed`, `sens`, `gain`, `fall`, `pal`, `color=RRGGBB` | Điều chỉnh |
| `eqB`, `eqM`, `eqT` (0–300), `eqreset=1` | EQ |
| `bcol`, `bzone`, `bblend`, `bspan`, `dirm`, `auto`, `autoSec`, `buzz` | Tùy chọn khác |
| `hw=1&bars=&leds=&map=&first=&pins=` | Cài đặt nâng cao (đèn tự khởi động lại) |
| `wifi=1&ssid=&pass=` | Đổi Wi-Fi (đèn tự khởi động lại) |
| `reboot=1` | Khởi động lại |

Đèn tự gửi trạng thái mỗi 200 ms (MTU lớn) hoặc 1 s (MTU nhỏ).
