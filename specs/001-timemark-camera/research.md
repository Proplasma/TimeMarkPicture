# Nghiên cứu kỹ thuật (Phase 0): TimeMark Camera

**Đặc tả tham chiếu**: [spec.md](file:///d:/Super-Tool/TimeMarkPicture/specs/001-timemark-camera/spec.md)

---

## 1. Nhúng EXIF GPS vào file `.jpg` không phụ thuộc thư viện ngoài

- **Quyết định**: Tự viết module `src/js/exif.js` (~180 dòng) thao tác trực tiếp trên `Uint8Array` / `DataView` của file JPEG xuất từ `<canvas>`.
- **Lý do**:
  - `canvas.toBlob('image/jpeg')` luôn tạo ra một file JPEG sạch bắt đầu bằng `0xFF 0xD8` (SOI) và thường có `APP0` (JFIF).
  - Việc chèn một khối `APP1` (`0xFF 0xE1` + `"Exif\0\0"` + cấu trúc TIFF Little-Endian) ngay sau SOI cho phép nhúng chuẩn xác:
    - **IFD0**: `Make` (ví dụ `samsung`), `Model` (tùy chọn), `Software`, `DateTime`, `Orientation` (`1`).
    - **ExifIFD**: `DateTimeOriginal`, `DateTimeDigitized`.
    - **GPS IFD**: `GPSVersionID`, `GPSLatitudeRef` (`N`/`S`), `GPSLatitude` (3 giá trị Rational độ/phút/giây), `GPSLongitudeRef` (`E`/`W`), `GPSLongitude` (3 giá trị Rational), `GPSAltitudeRef`, `GPSAltitude`, `GPSTimeStamp`, `GPSDateStamp`.
  - **Không cần CDN** (như `piexifjs` từ unpkg/jsdelivr), giúp file `/product/timemark-camera.html` hoạt động 100% độc lập kể cả khi không có mạng.
- **Phương án thay thế đã cân nhắc**: Nhúng nguyên mã nguồn `piexifjs` vào `/src/js/vendor/`. Không chọn vì thư viện cũ, dư thừa nhiều hàm đọc/sửa không dùng tới và nặng hơn so với nhu cầu chỉ ghi thẻ cơ bản.

---

## 2. Bản đồ mini trên tem & Vấn đề CORS của Canvas

- **Quyết định**: Dùng tile bản đồ CartoDB Voyager / OpenStreetMap với `img.crossOrigin = 'anonymous'` kết hợp bộ đệm tile trong phiên và **bộ vẽ bản đồ vector/radar dự phòng** trên Canvas.
- **Lý do**:
  - Khi vẽ `<img>` từ domain ngoài lên `<canvas>` để xuất ảnh, trình duyệt yêu cầu server ảnh trả về header `Access-Control-Allow-Origin: *`. Nếu không, `<canvas>` bị đánh dấu *tainted* và `canvas.toBlob()` sẽ lỗi `SecurityError`.
  - CartoDB (`basemaps.cartocdn.com`) và OpenStreetMap (`tile.openstreetmap.org`) hỗ trợ CORS cho phép vẽ lên Canvas.
  - Tuy nhiên, trong môi trường Kiosk mất mạng hoặc bị tường lửa chặn tile, nếu chỉ dựa vào ảnh mạng thì việc chụp ảnh có thể bị treo hoặc lỗi. Do đó, `minimap.js` đặt timeout ngắn (~2.5s) khi tải tile; nếu lỗi hoặc offline sẽ tự động vẽ nền bản đồ tối giản (lưới tọa độ kinh/vĩ tuyến, vòng tròn định vị, kim chỉ hướng và tọa độ tâm) để **thao tác chụp ảnh luôn thành công 100%**.
- **Phương án thay thế đã cân nhắc**: Dùng Google Static Maps API. Không chọn vì yêu cầu API Key trả phí và dễ gặp giới hạn quota.

---

## 3. Giao diện thanh trạng thái Samsung One UI 8.0 / 8.5

- **Quyết định**: Thiết kế thanh trạng thái (Status Bar) bằng HTML/CSS + SVG sắc nét mô phỏng chính xác ngôn ngữ thiết kế của **Samsung One UI 8.0 / 8.5**:
  - **Cạnh trái**: Đồng hồ (font sans-serif gọn kiểu One UI, không hiển thị giây trên thanh trạng thái mặc định) + tối đa 1–2 icon thông báo nhỏ tùy chọn.
  - **Cạnh phải**: Icon Wi-Fi (kèm mũi tên lên/xuống nhỏ tùy chọn), cột sóng SIM (4 hoặc 5 vạch, hỗ trợ tùy chọn 1 SIM / 2 SIM) + nhãn mạng `5G` / `LTE`, và **icon Pin dạng viên thuốc (Pill Battery) đặc trưng của One UI 7/8** với số `%` nằm gọn bên trong viên thuốc và tia sét khi đang sạc.
- **Dữ liệu thực vs Mô phỏng**:
  - Dùng `navigator.getBattery()` để lấy `%` pin thực và trạng thái sạc (`charging`) trên Android Chrome / WebView.
  - Dùng `navigator.onLine` và `navigator.connection?.type` để nhận biết Wi-Fi / Cellular khi trình duyệt hỗ trợ.
  - Vạch sóng SIM và chế độ `5G`/`4G` cho phép chỉnh trong **Menu ẩn (4-tap)** vì trình duyệt Android không cho phép web đọc trực tiếp từ modem.

---

## 4. Cơ chế hợp nhất `/src` → `/product` (Single-File HTML)

- **Quyết định**: Viết mã nguồn `/src` theo cấu trúc tách file CSS/JS dùng namespace `window.TimeMark`, kết hợp script `scripts/build.ps1` (PowerShell có sẵn trên Windows) để hợp nhất thành `product/timemark-camera.html`.
- **Lý do**:
  - Không yêu cầu người dùng cài Node.js, Vite hay Webpack để đồng bộ `/src` sang `/product`.
  - Chỉ cần chạy 1 lệnh `.\scripts\build.ps1` là toàn bộ CSS, JS được inline sạch sẽ vào `product/timemark-camera.html`.
  - Có thể chạy kiểm tra tự động sau khi build để đảm bảo không còn thẻ `<link>` hay `<script src>` trỏ ra file ngoài.
