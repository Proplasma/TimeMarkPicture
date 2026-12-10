# Mô hình dữ liệu (Phase 1): TimeMark Camera

**Đặc tả tham chiếu**: [spec.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/spec.md)

---

## 1. Cấu trúc State tập trung (`localStorage`)

Toàn bộ cấu hình được lưu dưới khóa `timemark_app_state_v1` trong `localStorage` để giữ nguyên thiết lập giữa các lần mở trình duyệt Kiosk.

### 1.1. `TimeMarkData` (Dữ liệu đóng dấu)
| Trường | Kiểu | Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `timeMode` | `'auto' \| 'manual_freeze' \| 'manual_tick'` | `'auto'` | `auto`: giờ máy; `manual_freeze`: đóng băng tại mốc chọn; `manual_tick`: chạy tiếp từ mốc chọn |
| `manualTimestamp` | `number` (epoch ms) | `null` | Mốc thời gian người dùng chọn trong Menu ẩn |
| `manualBaseRealTime` | `number` (epoch ms) | `null` | Thời điểm thực lúc bấm áp dụng `manual_tick` để tính độ lệch |
| `locationMode` | `'auto' \| 'manual'` | `'auto'` | Nguồn tọa độ GPS & độ cao |
| `manualLat` | `number` | `10.762622` | Vĩ độ ghi đè (`-90` đến `90`) |
| `manualLng` | `number` | `106.660172` | Kinh độ ghi đè (`-180` đến `180`) |
| `manualAlt` | `number` | `12` | Độ cao ghi đè (mét) |
| `addressMode` | `'auto' \| 'manual'` | `'auto'` | `auto`: lấy từ Reverse Geocoding; `manual`: nhập tay |
| `manualAddress` | `string` | `''` | Địa chỉ tùy chỉnh |
| `headingMode` | `'auto' \| 'manual'` | `'auto'` | Nguồn hướng la bàn |
| `manualHeading` | `number` | `0` | Góc phương vị (`0–359°`) |
| `note` | `string` | `''` | Ghi chú công việc hiển thị trên tem |
| `projectTitle` | `string` | `''` | Tên dự án / mã nhân viên |

### 1.2. `WatermarkStyle` (Giao diện tem)
| Trường | Kiểu | Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `templateId` | `'classic' \| 'card' \| 'minimal' \| 'field'` | `'card'` | Mẫu bố cục tem TimeMark |
| `position` | `'bl' \| 'br' \| 'tl' \| 'tr'` | `'bl'` | Vị trí góc (dưới trái, dưới phải, trên trái, trên phải) |
| `dateFormat` | `string` | `'DD/MM/YYYY HH:mm:ss'` | Định dạng hiển thị ngày giờ |
| `coordFormat` | `'decimal' \| 'dms'` | `'decimal'` | Hiển thị tọa độ thập phân hay Độ-Phút-Giây |
| `showMiniMap` | `boolean` | `true` | Bật/tắt bản đồ mini trên tem |
| `showCompass` | `boolean` | `true` | Bật/tắt hướng la bàn |
| `showAltitude` | `boolean` | `true` | Bật/tắt độ cao & độ chính xác |
| `fontScale` | `number` | `1.0` | Hệ số cỡ chữ (`0.8` – `1.4`) |
| `bgOpacity` | `number` | `0.55` | Độ mờ nền tem (`0` – `0.9`) |
| `logoDataUrl` | `string \| null` | `null` | Ảnh logo cá nhân/công ty dạng Base64 |

### 1.3. `StatusBarConfig` (Thanh trạng thái Samsung One UI 8.0/8.5)
| Trường | Kiểu | Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `syncTimeWithOverride` | `boolean` | `true` | Đồng bộ giờ trên Status Bar theo giờ ghi đè (nếu đang bật) |
| `useRealBattery` | `boolean` | `true` | Đọc `%` pin thực từ `navigator.getBattery()` |
| `fallbackBattery` | `number` | `82` | `%` pin hiển thị khi trình duyệt không hỗ trợ hoặc muốn đặt cố định |
| `forceCharging` | `boolean` | `false` | Ép hiển thị icon tia sét đang sạc |
| `wifiEnabled` | `boolean` | `true` | Hiện icon Wi-Fi |
| `wifiLevel` | `1 \| 2 \| 3 \| 4` | `4` | Số vạch sóng Wi-Fi |
| `simCount` | `1 \| 2` | `1` | Số cột sóng SIM hiển thị |
| `sim1Bars` | `0 \| 1 \| 2 \| 3 \| 4` | `4` | Số vạch sóng SIM 1 |
| `sim2Bars` | `0 \| 1 \| 2 \| 3 \| 4` | `3` | Số vạch sóng SIM 2 (khi `simCount === 2`) |
| `networkLabel` | `'5G' \| 'LTE' \| '4G' \| 'none'` | `'5G'` | Nhãn mạng di động cạnh cột sóng |
| `showVibrateIcon` | `boolean` | `true` | Hiện icon chế độ rung/im lặng kiểu One UI |

### 1.4. `LocationPreset` (Hồ sơ địa điểm lưu sẵn)
Lưu dưới dạng mảng JSON trong `localStorage` (`timemark_presets_v1`):
- `id`: chuỗi định danh duy nhất
- `name`: tên gợi nhớ (ví dụ: `"Công trình Quận 1"`, `"Kho Bình Dương"`)
- `lat`, `lng`, `alt`, `address`, `note`, `projectTitle`

---

## 2. Lưu trữ ảnh phiên làm việc (`IndexedDB`)

- **Database**: `TimeMarkGalleryDB` (version 1)
- **Object Store**: `photos` (keyPath: `id`, autoIncrement: `true`)
- **Cấu trúc bản ghi `CapturedPhoto`**:
  - `id`: `number`
  - `createdAt`: `number` (epoch ms)
  - `displayTime`: `string` (thời gian in trên tem)
  - `lat`, `lng`: `number`
  - `address`: `string`
  - `blob`: `Blob` (file `.jpg` hoàn chỉnh đã nhúng EXIF)
  - `thumbnailDataUrl`: `string` (ảnh thu nhỏ kích thước ~160px để hiển thị nhanh trong thư viện)
