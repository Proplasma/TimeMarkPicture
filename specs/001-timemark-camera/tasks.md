# Danh sách công việc triển khai: TimeMark Camera (HTML Kiosk Edition)

**Mã tính năng**: `001-timemark-camera`  
**Tài liệu tham chiếu**: [spec.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/spec.md), [plan.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/plan.md), [data-model.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/data-model.md)

---

## Phase 1: Setup (Khởi tạo cấu trúc dự án & Công cụ đóng gói)

- [X] T001 Tạo cấu trúc thư mục `src/css/`, `src/js/`, `product/` và `scripts/` theo `plan.md`
- [X] T002 [P] Tạo khung HTML chính (Kiosk Shell, Status Bar, Viewfinder, cụm nút Camera, Modal/Bottom Sheet) trong `src/index.html`
- [X] T003 [P] Tạo CSS nền tảng (reset, biến màu tối ưu cho Samsung One UI, khóa cuộn & `overscroll-behavior: none` chống pull-to-refresh) trong `src/css/base.css`
- [X] T004 [P] Viết script hợp nhất `/src` thành 1 file HTML duy nhất `product/timemark-camera.html` (inline toàn bộ CSS/JS nội bộ, kiểm tra không còn link ngoài) trong `scripts/build.ps1`

---

## Phase 2: Foundational (Nền tảng State & Khởi tạo ứng dụng)

**Mục tiêu**: Xây dựng bộ quản lý trạng thái tập trung và vòng đời khởi tạo để mọi User Story dùng chung.

- [X] T005 Xây dựng quản lý trạng thái tập trung (`TimeMarkData`, `WatermarkStyle`, `StatusBarConfig`, `LocationPreset`) kèm lưu/đọc `localStorage` (`timemark_app_state_v1`, `timemark_presets_v1`) và ràng buộc giá trị (`timeMode`: `'auto' | 'manual_freeze' | 'manual_tick'`, `manualLat`: `-90..90`, `manualLng`: `-180..180`, `fontScale`: `0.8..1.4`, `bgOpacity`: `0..0.9`, `simCount`: `1 | 2`, `sim1Bars`/`sim2Bars`: `0..4`) trong `src/js/state.js`
- [X] T006 Xây dựng bộ khởi tạo ứng dụng, kiểm tra `window.isSecureContext` (cảnh báo nếu không chạy trên HTTPS/localhost) và điều phối sự kiện giữa các module trong `src/js/app.js`

---

## Phase 3: User Story 1 - Chụp ảnh TimeMark chuẩn xác như app gốc (P1)

**Mục tiêu**: Người dùng mở app, ngắm trực tiếp qua camera với lớp tem cập nhật thời gian thực, chỉnh tỷ lệ/zoom/flash/timer và chụp ra file `.jpg` độ phân giải gốc.

**Kiểm thử độc lập**: Cấp quyền Camera & GPS, chọn tỷ lệ `4:3` hoặc `16:9`, bấm chụp và kiểm tra file `.jpg` tải về giữ nguyên độ phân giải cao và tem sắc nét khớp với khung ngắm.

- [X] T007 [P] [US1] Tạo giao diện khung ngắm camera, lưới 3×3, thanh zoom và cụm nút điều khiển chụp ảnh phía dưới mô phỏng camera Android trong `src/css/camera.css`
- [X] T008 [P] [US1] Tạo kiểu dáng cho 4 mẫu tem TimeMark (`classic`, `card`, `minimal`, `field`) và định vị 4 góc (`bl`, `br`, `tl`, `tr`) trong `src/css/watermark.css`
- [X] T009 [P] [US1] Triển khai điều khiển `getUserMedia` (đổi camera trước/sau, chọn ống kính, tỷ lệ `4:3`/`16:9`/`1:1`/`Full`, zoom, flash `torch`, hẹn giờ `3s`/`5s`/`10s`) trong `src/js/camera.js`
- [X] T010 [P] [US1] Triển khai cảm biến thời gian thực (`Geolocation.watchPosition`, `DeviceOrientationEvent` cho la bàn, Reverse Geocoding qua OpenStreetMap Nominatim có cache & fallback khi mất mạng) trong `src/js/sensors.js`
- [X] T011 [US1] Triển khai render tem TimeMark thời gian thực lên Viewfinder và bộ ghép ảnh `<canvas>` ở độ phân giải gốc của video (`videoWidth × videoHeight`), xuất `.jpg` trong `src/js/watermark.js`
- [X] T012 [US1] Tạo Bottom Sheet cài đặt công khai cho phép chọn mẫu tem, vị trí góc, định dạng ngày/tọa độ, cỡ chữ, độ mờ nền, bật/tắt lưới và logo trong `src/css/panels.css` và `src/js/app.js`

---

## Phase 4: User Story 3 - Giao diện Kiosk chuẩn Samsung One UI 8.0 / 8.5 (P1)

**Mục tiêu**: Thanh trạng thái ghim cứng trên cùng giống hệt Samsung One UI 8.0/8.5, hiển thị giờ thực, pin viên thuốc đọc `%` pin thực, Wi-Fi/sóng SIM và hỗ trợ bắt cử chỉ 4-tap vào đồng hồ.

**Kiểm thử độc lập**: Mở app toàn màn hình trên Android Chrome/Kiosk, xác nhận thanh trạng thái ghim cứng trên cùng, `%` pin khớp với máy, không có nút ghi đè công khai nào trên màn hình.

- [X] T013 [P] [US3] Thiết kế CSS & SVG thanh trạng thái Samsung One UI 8.0 / 8.5 (đồng hồ góc trái, icon Wi-Fi, cột sóng 1–2 SIM + nhãn `5G`/`LTE`, icon pin viên thuốc với `%` nằm bên trong và tia sét sạc) trong `src/css/statusbar.css`
- [X] T014 [US3] Triển khai cập nhật đồng hồ (hỗ trợ đồng bộ theo giờ ghi đè), đọc `navigator.getBattery()` (`level`, `charging`), đọc `navigator.onLine`/`navigator.connection` và bộ đếm **4 lần chạm liên tiếp** (reset nếu khoảng cách > `600ms`) trên vùng đồng hồ trong `src/js/statusbar.js`

---

## Phase 5: User Story 2 - Ghi đè thông tin TimeMark qua Menu ẩn (P1)

**Mục tiêu**: Toàn bộ tính năng chỉnh tay/ghi đè được giấu kín khỏi giao diện chính và chỉ mở ra khi nhấp 4 lần liên tiếp vào đồng hồ trên thanh trạng thái.

**Kiểm thử độc lập**: Xác nhận màn hình chính không có nút chỉnh tay; nhấp 4 lần liên tiếp vào giờ trên thanh trạng thái để mở Menu ẩn, nhập ngày giờ/tọa độ/địa chỉ mới, đóng menu và chụp ảnh có tem hiển thị đúng thông tin đã ghi đè.

- [X] T015 [US2] Tạo giao diện Menu ẩn (3 tab: Ghi đè dữ liệu, Hồ sơ Preset, Cài đặt thanh trạng thái One UI 8) hoàn toàn ẩn khỏi DOM/UI công khai cho đến khi được kích hoạt trong `src/css/panels.css` và `src/js/hidden-menu.js`
- [X] T016 [US2] Triển khai logic ghi đè từng trường (`timeMode`: đóng băng / chạy tiếp từ mốc chọn, tọa độ, địa chỉ, độ cao, la bàn, ghi chú, tên dự án) và quản lý `LocationPreset` (thêm/xóa/áp dụng 1 chạm) trong `src/js/hidden-menu.js`
- [X] T017 [US2] Kết nối sự kiện 4-tap từ `src/js/statusbar.js` để mở `src/js/hidden-menu.js` và cập nhật lại Viewfinder/Status Bar ngay khi lưu

---

## Phase 6: User Story 4 - Bản đồ mini trên tem & Nhúng tọa độ EXIF vào `.jpg` (P2)

**Mục tiêu**: Tem TimeMark hiển thị bản đồ mini đúng tọa độ hiện hành (có fallback khi offline) và file `.jpg` xuất ra chứa đầy đủ metadata EXIF/GPS chuẩn.

**Kiểm thử độc lập**: Bật bản đồ mini, chụp ảnh (ở cả chế độ thực và ghi đè), kiểm tra file `.jpg` bằng trình đọc EXIF để xác nhận `DateTimeOriginal`, `GPSLatitude`, `GPSLongitude`, `GPSAltitude` khớp với tem.

- [X] T018 [P] [US4] Triển khai tải tile bản đồ CORS (`crossOrigin="anonymous"`, timeout 2.5s) kèm bộ vẽ bản đồ vector/radar dự phòng khi mất mạng để vẽ lên Canvas trong `src/js/minimap.js`
- [X] T019 [P] [US4] Triển khai bộ ghi EXIF/GPS nhị phân chuẩn JPEG `APP1` (IFD0, ExifIFD `DateTimeOriginal`/`DateTimeDigitized`, GPS IFD `GPSLatitude`/`GPSLongitude`/`GPSAltitude`) không phụ thuộc thư viện ngoài trong `src/js/exif.js`
- [X] T020 [US4] Tích hợp `minimap.js` và `exif.js` vào quy trình render và xuất file `.jpg` trong `src/js/watermark.js`

---

## Phase 7: User Story 5 - Đóng dấu lên ảnh có sẵn & Thư viện ảnh tạm (P3)

**Mục tiêu**: Cho phép chọn ảnh từ bộ nhớ máy để gắn tem TimeMark + ghi EXIF mới, và xem/tải/xóa các ảnh vừa chụp trong phiên.

**Kiểm thử độc lập**: Tải lên 1 ảnh có sẵn, chỉnh tem và xuất ra file `.jpg` mới; bấm thumbnail góc dưới để xem và tải lại ảnh trong thư viện tạm.

- [X] T021 [US5] Triển khai lưu trữ `IndexedDB` (`TimeMarkGalleryDB`, store `photos`), hiển thị thumbnail góc dưới, modal xem lại/tải/xóa ảnh và tính năng nhập ảnh từ máy để đóng dấu trong `src/js/gallery.js`
- [X] T022 [US5] Tích hợp nút mở thư viện ảnh và nút đóng dấu ảnh có sẵn vào cụm điều khiển camera trong `src/index.html` và `src/js/app.js`

---

## Phase 8: Polish & Đóng gói `/src` → `/product`

- [X] T023 Chạy `.\scripts\build.ps1` để tạo `product/timemark-camera.html` và xác thực file hợp nhất chạy độc lập không lỗi console
- [ ] T024 Kiểm thử đầu-cuối toàn bộ kịch bản trong [quickstart.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/quickstart.md) (One UI 8 Status Bar, 4-tap Menu ẩn, chụp độ phân giải gốc, bản đồ mini offline/online, kiểm tra EXIF `.jpg`)

---

## Thứ tự phụ thuộc & Chiến lược triển khai

- **Phụ thuộc**: Phase 1 (Setup) → Phase 2 (Foundational) → Phase 3, 4, 5 (MVP P1: Camera + One UI 8 Status Bar + Menu ẩn 4-tap) → Phase 6 (P2: Mini-map + EXIF) → Phase 7 (P3: Thư viện & Đóng dấu ảnh) → Phase 8 (Build & Kiểm thử).
- **Thực thi song song**: Trong mỗi Phase, các task đánh dấu `[P]` thao tác trên các file CSS/JS độc lập nên có thể viết song song trước khi ghép nối ở task tích hợp.
- **Phạm vi MVP đề xuất**: Hoàn thành Phase 1 → Phase 6 để có ngay công cụ chụp ảnh TimeMark chuẩn One UI 8, có Menu ẩn 4-tap, bản đồ mini và EXIF `.jpg` đóng gói tại `/product/timemark-camera.html`.
