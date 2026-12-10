# Hướng dẫn chạy & kiểm thử nhanh (Quickstart)

**Đặc tả tham chiếu**: [spec.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/spec.md)  
**Kế hoạch kỹ thuật**: [plan.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/plan.md)

---

## 1. Quy trình phát triển & Đóng gói (`/src` → `/product`)

1. **Chỉnh sửa mã nguồn** trong thư mục `/src` (`index.html`, `css/*.css`, `js/*.js`).
2. **Đóng gói sang 1 file duy nhất** tại thư mục `/product`:
   ```powershell
   .\scripts\build.ps1
   ```
   Lệnh này hợp nhất toàn bộ CSS/JS từ `/src` thành file duy nhất `product/timemark-camera.html`.

---

## 2. Chạy kiểm thử trên thiết bị

> **Lưu ý quan trọng**: Camera và GPS trên trình duyệt di động yêu cầu ngữ cảnh bảo mật (`HTTPS` hoặc `localhost`).

- **Kiểm thử trên máy tính**:
  Chạy một HTTP server tĩnh tại thư mục gốc (ví dụ Python `python -m http.server 8080` hoặc VS Code Live Server) và mở `http://localhost:8080/product/timemark-camera.html`.
- **Kiểm thử trên điện thoại Android (Kiosk Mode)**:
  Đưa file `product/timemark-camera.html` lên host HTTPS tĩnh (GitHub Pages / Cloudflare Pages / server nội bộ có HTTPS) và mở bằng trình duyệt Kiosk hoặc Chrome ở chế độ toàn màn hình.

---

## 3. Kịch bản xác thực đầu-cuối (End-to-End Validation)

1. **Giao diện sạch & One UI 8 Status Bar**:
   - Kiểm tra cạnh trên màn hình có thanh trạng thái One UI 8 (giờ góc trái, Wi-Fi + sóng SIM + pin viên thuốc góc phải).
   - Xác nhận **không có nút nào** liên quan đến chỉnh tay/ghi đè trên màn hình chính.
2. **Chụp ảnh thực & Bản đồ mini**:
   - Cấp quyền Camera và Vị trí, đợi GPS khóa tọa độ và bản đồ mini hiển thị.
   - Bấm chụp, kiểm tra file `.jpg` tải về có tem sắc nét khớp với khung ngắm.
3. **Mở Menu ẩn bằng 4-tap**:
   - Nhấp **4 lần liên tiếp** vào chữ hiển thị giờ ở góc trên bên trái thanh trạng thái.
   - Xác nhận Menu ẩn trượt lên, chuyển Thời gian/Tọa độ/Địa chỉ sang `Thủ công`, nhập thông tin mới và đóng menu.
   - Chụp ảnh mới và kiểm tra lại ảnh `.jpg` bằng công cụ xem EXIF để xác nhận thẻ `DateTimeOriginal`, `GPSLatitude`, `GPSLongitude` khớp với thông tin ghi đè trên tem.
4. **Đóng dấu ảnh có sẵn**:
   - Chọn tính năng đóng dấu ảnh từ thư viện máy, kiểm tra ảnh `.jpg` xuất ra có tem và EXIF mới.
