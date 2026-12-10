# Kế hoạch triển khai kỹ thuật: TimeMark Camera (HTML Kiosk Edition)

**Mã tính năng**: `001-timemark-camera`  
**Đặc tả tham chiếu**: [spec.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/spec.md)  
**Ngày lập kế hoạch**: 2026-12-10

---

## 1. Bối cảnh kỹ thuật (Technical Context)

| Hạng mục | Lựa chọn / Giải pháp |
| :--- | :--- |
| **Nền tảng chạy** | Trình duyệt Web hiện đại (tối ưu cho Android Chrome / Android WebView Kiosk Mode) |
| **Ngôn ngữ & Công nghệ lõi** | Vanilla HTML5, CSS3, JavaScript (ES6+), không phụ thuộc framework nặng |
| **API Phần cứng & Trình duyệt** | `MediaDevices.getUserMedia`, `Geolocation API`, `DeviceOrientationEvent`, `Battery Status API` (`navigator.getBattery`), `Network Information API`, `IndexedDB`, `localStorage`, `Canvas 2D` |
| **Xử lý EXIF `.jpg`** | Module JS thuần tự viết (zero-dependency) chèn trực tiếp `APP1` EXIF/GPS segment vào luồng byte JPEG |
| **Bản đồ mini & Địa chỉ** | Tile bản đồ công cộng hỗ trợ CORS (`crossOrigin="anonymous"`) + cơ chế vẽ bản đồ vector/radar dự phòng khi offline; Reverse Geocoding qua OpenStreetMap Nominatim (có cache & fallback) |
| **Cấu trúc bàn giao** | `/src` (mã nguồn tách module) + `/product/timemark-camera.html` (1 file HTML duy nhất hợp nhất toàn bộ CSS/JS/SVG) |
| **Công cụ đóng gói (`/src` → `/product`)** | Script build nhẹ không cần cài `node_modules` ngoài (Node.js hoặc PowerShell) đọc `src/index.html`, inline toàn bộ CSS/JS/SVG thành `product/timemark-camera.html` |

---

## 2. Cấu trúc dự án (Project Structure)

```text
TimeMarkPicture/
├── specs/
│   └── 001-timemark-camera/
│       ├── spec.md              # Đặc tả yêu cầu
│       ├── plan.md              # Kế hoạch kỹ thuật (file này)
│       ├── research.md          # Nghiên cứu giải pháp & đánh đổi
│       ├── data-model.md        # Mô hình dữ liệu & lưu trữ
│       ├── quickstart.md        # Hướng dẫn chạy, build & kiểm thử
│       └── checklists/
│           └── requirements.md
├── src/                         # Mã nguồn phát triển tách gọn
│   ├── index.html               # Khung HTML chính (Kiosk Shell + Viewfinder + Modals)
│   ├── css/
│   │   ├── base.css             # Reset, biến màu, khóa scroll/pull-to-refresh
│   │   ├── statusbar.css        # Thanh trạng thái Samsung One UI 8.0 / 8.5
│   │   ├── camera.css           # Viewfinder, lưới 3x3, cụm nút chụp kiểu Samsung
│   │   ├── watermark.css        # Kiểu dáng các mẫu tem TimeMark & bản đồ mini
│   │   └── panels.css           # Bottom sheet cài đặt công khai & Menu ẩn 4-tap
│   └── js/
│       ├── state.js             # Quản lý trạng thái tập trung & lưu localStorage
│       ├── statusbar.js         # Đồng hồ thực/đồng bộ, Battery API, 4-tap detector
│       ├── camera.js            # Quản lý getUserMedia, đổi cam, zoom, flash, timer
│       ├── sensors.js           # GPS watchPosition, La bàn, Reverse Geocoding
│       ├── minimap.js           # Tải tile bản đồ CORS + vẽ mini-map lên Canvas
│       ├── watermark.js         # Render lớp tem lên Viewfinder & ghép Canvas độ phân giải gốc
│       ├── exif.js              # Bộ ghi EXIF/GPS nhị phân chuẩn JPEG APP1
│       ├── gallery.js           # Lưu/xem/tải ảnh tạm bằng IndexedDB & Import ảnh có sẵn
│       ├── hidden-menu.js       # Giao diện & logic Menu ẩn (Override + Presets + StatusBar config)
│       └── app.js               # Khởi tạo ứng dụng & kết nối sự kiện
├── product/
│   └── timemark-camera.html     # File HTML duy nhất hợp nhất từ /src (chạy trực tiếp)
└── scripts/
    └── build.ps1                # Script hợp nhất /src -> /product/timemark-camera.html (zero-dependency)
```

---

## 3. Kiến trúc luồng xử lý chính

### 3.1. Luồng hiển thị & chụp ảnh (WYSIWYG High-Res Pipeline)
1. **Viewfinder**: `<video>` phát luồng camera theo `aspect-ratio` đã chọn (`4:3`, `16:9`, `1:1`, `Full`), phía trên phủ lớp HTML/SVG tem TimeMark cập nhật theo thời gian thực để người dùng căn góc mượt mà ở 60fps.
2. **Khi bấm chụp**:
   - Đọc kích thước thực của khung hình video (`video.videoWidth × video.videoHeight`) và tính vùng cắt (crop) khớp với tỷ lệ khung hình đang chọn.
   - Vẽ khung hình video lên `<canvas>` ẩn ở độ phân giải gốc.
   - Vẽ lớp tem TimeMark (nền mờ, chữ, icon, logo, bản đồ mini) lên `<canvas>` theo tỷ lệ quy đổi từ kích thước hiển thị sang độ phân giải gốc, đảm bảo chữ và bản đồ sắc nét tuyệt đối.
   - Xuất ảnh thô dạng `.jpg` (`canvas.toBlob('image/jpeg', 0.92)`), chuyển sang `ArrayBuffer`.
   - Chạy qua `exif.js` để tiêm thẻ `DateTimeOriginal`, `GPSLatitude`, `GPSLongitude`, `GPSAltitude` khớp với dữ liệu trên tem.
   - Lưu vào `IndexedDB` (hiển thị thumbnail góc dưới) và tự động tải về hoặc mở chia sẻ.

### 3.2. Luồng Menu ẩn (4-Tap Secret Trigger)
- Trên màn hình chính, **không tồn tại** bất kỳ nút hay nhãn nào liên quan đến ghi đè dữ liệu.
- `statusbar.js` gắn bộ lắng nghe chạm (`pointerdown`) vào vùng đồng hồ trên thanh trạng thái One UI 8:
  - Đếm số lần chạm liên tiếp; tự reset bộ đếm nếu khoảng cách giữa 2 lần chạm > `600ms`.
  - Khi đạt đúng `4` lần chạm, phát sự kiện mở `hidden-menu.js` (Bottom Sheet trượt lên).
  - Trong Menu ẩn có 3 tab gọn gàng:
    1. **Dữ liệu (Override)**: Bật/tắt chế độ thủ công cho Giờ (đóng băng hoặc chạy tiếp), Tọa độ (nhập tay/chọn bản đồ), Địa chỉ, Độ cao, La bàn, Ghi chú.
    2. **Hồ sơ (Presets)**: Lưu/gọi nhanh các địa điểm + ghi chú hay dùng.
    3. **Thanh trạng thái (One UI 8)**: Bật/tắt đồng bộ giờ thanh trạng thái theo giờ ghi đè, chỉnh số vạch sóng SIM, loại mạng (`5G`/`4G`/`Wi-Fi`), mức pin dự phòng, các icon phụ.

### 3.3. Chiến lược đóng gói `/src` → `/product`
- Để đảm bảo chạy trực tiếp được bằng 1 file duy nhất (kể cả trong Android Kiosk WebView), toàn bộ file JS trong `/src/js/` được viết theo chuẩn IIFE/namespace sạch (`window.TimeMark.*`), không dùng `import/export` phụ thuộc HTTP server.
- Script `scripts/build.ps1` (chạy trực tiếp trên Windows PowerShell có sẵn, không cần cài Node/npm) đọc `src/index.html`, thay thế các thẻ `<link rel="stylesheet" href="...">` bằng nội dung `<style>...</style>` và thay thế các thẻ `<script src="..."></script>` bằng nội dung `<script>...</script>`, xuất ra `product/timemark-camera.html`.
- Nhờ vậy, mở trực tiếp `src/index.html` qua local server để debug và chạy `product/timemark-camera.html` cho kết quả giống nhau 100%.

---

## 4. Các giai đoạn thiết kế chi tiết

- **Phase 0 (Research)**: Đã hoàn thành trong [research.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/research.md) — giải quyết các vấn đề CORS của bản đồ mini, nhúng EXIF nhị phân không cần thư viện ngoài, độ chính xác của Samsung One UI 8 Status Bar và tương thích Kiosk Mode.
- **Phase 1 (Data Model & Validation)**: Đã hoàn thành trong [data-model.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/data-model.md) và [quickstart.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/quickstart.md).
