# TimeMarkPicture

Công cụ chụp ảnh TimeMark nền tảng HTML (tối ưu cho Android Kiosk Mode) với giao diện thanh trạng thái Samsung One UI 8.0 / 8.5, bản đồ mini, nhúng EXIF GPS vào file `.jpg` và Menu ẩn 4-tap.

## Cấu trúc thư mục

- `src/`: Mã nguồn tách module (HTML/CSS/JS).
- `product/timemark-camera.html`: File HTML duy nhất đã hợp nhất, mở và chạy trực tiếp.
- `scripts/build.ps1`: Script đồng bộ từ `src/` sang `product/timemark-camera.html`.
- `specs/`: Tài liệu đặc tả, thiết kế và danh sách công việc.
