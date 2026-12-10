# Đặc tả tính năng: Ứng dụng chụp ảnh TimeMark (HTML Kiosk Edition)

**Mã tính năng**: `001-timemark-camera`  
**Ngày tạo**: 2026-12-10  
**Trạng thái**: Draft (Đã chốt phạm vi ban đầu)

---

## 1. Tổng quan & Phạm vi (Overview & Scope)

Xây dựng một công cụ chụp ảnh TimeMark chạy trực tiếp trên trình duyệt (đặc biệt tối ưu cho **chế độ Kiosk / Toàn màn hình trên Android**), mang lại trải nghiệm như một ứng dụng camera gốc trên điện thoại Samsung (One UI 8.0 / 8.5). Ứng dụng cho phép hiển thị và đóng dấu thời gian, tọa độ GPS, địa chỉ, bản đồ mini và thông tin tùy chỉnh lên ảnh theo thời gian thực hoặc theo dữ liệu ghi đè thủ công, đồng thời nhúng đầy đủ metadata EXIF GPS vào file ảnh `.jpg` xuất ra.

### Cấu trúc bàn giao mã nguồn
- `/src`: Chứa mã nguồn được tổ chức tách gọn theo từng module chức năng để dễ bảo trì và phát triển.
- `/product`: Chứa **1 file `.html` duy nhất** được hợp nhất từ `/src`, có thể mở và chạy trực tiếp ngay lập tức mà không cần cài đặt phức tạp.
- Có cơ chế đồng bộ/đóng gói nhất quán: mọi cập nhật ở `/src` phải được phản ánh đầy đủ sang file hợp nhất ở `/product`.

---

## 2. Kịch bản người dùng & Kiểm thử (User Scenarios & Testing)

### User Story 1 - Chụp ảnh TimeMark chuẩn xác như app gốc (Ưu tiên: P1)
Người dùng mở ứng dụng trên điện thoại (hoặc trình duyệt Kiosk), ngắm qua khung hình camera trực tiếp có lớp tem TimeMark hiển thị sẵn theo thời gian thực, bấm chụp và nhận được ảnh `.jpg` độ phân giải cao với tem đóng dấu sắc nét khớp với những gì nhìn thấy trên màn hình.

**Lý do ưu tiên**: Đây là giá trị cốt lõi nhất của sản phẩm; nếu chụp chậm, mờ hoặc tem bị lệch so với khung ngắm thì ứng dụng không thể thay thế app thật.

**Kịch bản kiểm thử độc lập**: Mở ứng dụng, cấp quyền Camera và GPS, căn góc và bấm chụp. Ảnh tải về phải có định dạng `.jpg`, đúng tỷ lệ khung hình đã chọn, tem TimeMark rõ nét và khớp bố cục trên màn hình.

**Tiêu chí chấp nhận (Acceptance Scenarios)**:
1. **Given** người dùng đã cấp quyền Camera và Vị trí, **When** mở màn hình chính, **Then** khung ngắm hiển thị hình ảnh trực tiếp từ camera cùng lớp tem TimeMark cập nhật giờ và tọa độ theo thời gian thực.
2. **Given** người dùng đang ngắm chụp ở tỷ lệ `4:3` hoặc `16:9`, **When** bấm nút chụp, **Then** hệ thống phát phản hồi chụp (nháy màn hình/âm thanh tùy chọn) và xuất file `.jpg` giữ nguyên độ phân giải gốc của luồng camera kèm tem được vẽ sắc nét.
3. **Given** thiết bị có nhiều ống kính hoặc camera trước/sau, **When** người dùng bấm chuyển đổi camera hoặc kéo thanh zoom, **Then** khung ngắm chuyển đổi mượt mà và giữ nguyên lớp tem TimeMark phía trên.

---

### User Story 2 - Ghi đè thông tin TimeMark qua Menu ẩn (Manual Override) (Ưu tiên: P1)
Người dùng cần điều chỉnh lại ngày, giờ, tọa độ, địa chỉ hoặc nội dung ghi chú khác với thông số thực tế của máy tại thời điểm chụp (hoặc khóa cố định một địa điểm hay dùng), nhưng **giao diện chính tuyệt đối không được để lộ nút hay dấu hiệu của chế độ chỉnh tay** để đảm bảo tính tự nhiên khi người khác nhìn vào màn hình. Toàn bộ tính năng ghi đè phải được giấu trong một **Menu ẩn**, chỉ mở ra khi nhấp **4 lần liên tiếp** vào vị trí hiển thị thời gian trên thanh trạng thái trên cùng.

**Lý do ưu tiên**: Là yêu cầu cốt lõi về trải nghiệm và độ tự nhiên của giao diện; ẩn chế độ thủ công giúp màn hình chụp ảnh trông hoàn toàn giống một app camera / TimeMark tiêu chuẩn.

**Kịch bản kiểm thử độc lập**: Ở màn hình chính, xác nhận không có bất kỳ nút "Override/Fake/Chỉnh tay" nào hiển thị. Nhấp 4 lần liên tiếp vào đồng hồ trên thanh trạng thái để mở Menu ẩn, nhập mốc ngày/giờ và tọa độ/địa chỉ tùy chỉnh, đóng menu và chụp ảnh. Ảnh xuất ra phải hiển thị chính xác thông tin đã ghi đè trong khi giao diện chính vẫn giữ nguyên vẻ ngoài bình thường.

**Tiêu chí chấp nhận (Acceptance Scenarios)**:
1. **Given** người dùng đang ở màn hình chụp ảnh thông thường, **When** quan sát toàn bộ giao diện và các nút điều khiển công khai, **Then** không hiển thị bất kỳ nhãn, công tắc hay lối vào rõ ràng nào của chế độ ghi đè thủ công.
2. **Given** người dùng nhấp 4 lần liên tiếp (trong khoảng thời gian ngắn, ví dụ ≤ 2 giây) vào vùng hiển thị giờ trên thanh trạng thái, **When** đủ 4 lần chạm, **Then** Menu ẩn (Override Panel) bật lên cho phép chuyển từng trường (Thời gian, Tọa độ, Địa chỉ, Độ cao, La bàn, Cấu hình Status Bar) từ `Tự động` sang `Thủ công` và nhập giá trị mới.
3. **Given** người dùng chọn một mốc thời gian tùy chỉnh trong Menu ẩn, **When** bật tùy chọn "Chạy tiếp từ mốc này" (hoặc "Đóng băng tại mốc này") và đóng Menu ẩn, **Then** đồng hồ trên tem (và trên thanh trạng thái nếu đồng bộ) hoạt động đúng theo chế độ đã chọn mà không để lại dấu vết đang bật chế độ thủ công trên màn hình chính.
4. **Given** người dùng đã thiết lập một bộ thông tin hoàn chỉnh (địa điểm, ghi chú, mẫu tem), **When** lưu thành Hồ sơ (Preset) trong Menu ẩn, **Then** lần sau có thể gọi lại toàn bộ thông số chỉ với 1 chạm.

---

### User Story 3 - Giao diện Kiosk chuẩn Samsung One UI 8.0 / 8.5 (Ưu tiên: P1)
Khi chạy trong trình duyệt Kiosk Mode trên Android (nơi thanh trạng thái thật của hệ thống bị ẩn), người dùng cần toàn bộ giao diện trông giống hệt một chiếc điện thoại Samsung đang chạy One UI 8.0 / 8.5, có thanh trạng thái ghim cứng trên cùng hiển thị giờ, pin thực và các biểu tượng kết nối.

**Lý do ưu tiên**: Đảm bảo trải nghiệm tự nhiên và liền mạch khi chạy toàn màn hình trên thiết bị Android thực tế.

**Kịch bản kiểm thử độc lập**: Mở ứng dụng ở chế độ toàn màn hình / Kiosk trên thiết bị Android, đối chiếu phần thanh trạng thái trên cùng và cụm điều khiển camera phía dưới với giao diện One UI 8.0/8.5.

**Tiêu chí chấp nhận (Acceptance Scenarios)**:
1. **Given** ứng dụng chạy ở chế độ toàn màn hình/Kiosk, **When** quan sát cạnh trên màn hình, **Then** thanh trạng thái phong cách Samsung One UI 8.0/8.5 được ghim cố định, hiển thị giờ hiện tại, biểu tượng pin dạng viên thuốc kèm `%` pin thực của máy (và tia sét nếu đang sạc), biểu tượng Wi-Fi, vạch sóng SIM/5G/4G.
2. **Given** người dùng muốn điều chỉnh các biểu tượng không thể đọc từ trình duyệt (số vạch sóng SIM, chế độ 5G/4G/Wi-Fi, icon chuông/GPS), **When** mở phần Cài đặt thanh trạng thái, **Then** có thể tùy chỉnh trạng thái hiển thị của các icon này và lưu lại cho các phiên sau.
3. **Given** người dùng thao tác vuốt từ trên xuống hoặc chạm nhầm vùng rìa, **When** sử dụng ở chế độ Kiosk, **Then** trình duyệt không bị kích hoạt kéo-để-tải-lại-trang (pull-to-refresh) làm gián đoạn quá trình chụp.

---

### User Story 4 - Bản đồ mini trên tem & Nhúng tọa độ EXIF vào `.jpg` (Ưu tiên: P2)
Ảnh chụp ra không chỉ hiển thị chữ mà còn có một khung bản đồ mini đánh dấu vị trí trên tem TimeMark, đồng thời tệp `.jpg` tải về phải chứa đầy đủ dữ liệu EXIF GPS (Lat, Long, Altitude, DateTimeOriginal) khớp với thông tin trên tem.

**Lý do ưu tiên**: Tăng độ chân thực và tính chuyên nghiệp của ảnh TimeMark khi kiểm tra trực quan lẫn khi đọc metadata của file ảnh.

**Kịch bản kiểm thử độc lập**: Chụp một bức ảnh có bật bản đồ mini, tải file `.jpg` về và mở bằng trình xem thông tin ảnh (EXIF viewer) để kiểm tra tọa độ GPS và thời gian chụp được nhúng bên trong file.

**Tiêu chí chấp nhận (Acceptance Scenarios)**:
1. **Given** người dùng bật hiển thị Bản đồ mini trên tem, **When** ở chế độ Tự động hoặc Ghi đè tọa độ, **Then** bản đồ mini tự động căn tâm theo tọa độ đang dùng và có ghim đánh dấu vị trí.
2. **Given** ứng dụng xuất ra file ảnh `.jpg`, **When** kiểm tra metadata của file bằng công cụ đọc EXIF chuẩn, **Then** các thẻ `DateTimeOriginal`, `GPSLatitude`, `GPSLongitude`, `GPSAltitude` khớp với thông tin hiển thị trên tem ảnh.

---

### User Story 5 - Đóng dấu lên ảnh có sẵn & Thư viện ảnh tạm (Ưu tiên: P3)
Người dùng có thể chọn một bức ảnh có sẵn từ bộ nhớ máy để gắn tem TimeMark (và ghi đè EXIF), hoặc xem lại/tải lại các ảnh vừa chụp trong phiên làm việc.

**Kịch bản kiểm thử độc lập**: Tải lên một ảnh `.jpg`/`.png` từ thư viện máy, chỉnh tem TimeMark và xuất ra ảnh `.jpg` mới có tem và EXIF.

**Tiêu chí chấp nhận (Acceptance Scenarios)**:
1. **Given** người dùng chọn chế độ "Đóng dấu ảnh có sẵn", **When** chọn ảnh từ thiết bị, **Then** ảnh được nạp vào khung xem trước với lớp tem TimeMark có thể tùy chỉnh vị trí, nội dung trước khi xuất file `.jpg`.
2. **Given** người dùng đã chụp nhiều ảnh trong phiên, **When** bấm vào ô thu nhỏ (thumbnail) ở góc dưới, **Then** mở được thư viện tạm để xem lại, tải lại hoặc xóa ảnh.

---

## 3. Yêu cầu chức năng (Functional Requirements)

### Nhóm A: Điều khiển Camera & Chụp ảnh
- **FR-001**: Hệ thống phải truy cập được camera trước và sau, hỗ trợ chuyển đổi ống kính (nếu thiết bị có nhiều camera) và chọn tỷ lệ khung hình (`4:3`, `16:9`, `1:1`, `Full`).
- **FR-002**: Hỗ trợ điều chỉnh Zoom, bật/tắt lưới căn chỉnh 3×3, hẹn giờ chụp (`3s`, `5s`, `10s`) và bật/tắt đèn Flash (trên các thiết bị/trình duyệt hỗ trợ).
- **FR-003**: Ảnh xuất ra phải được render ở độ phân giải gốc của luồng camera (không bị giảm chất lượng theo kích thước màn hình hiển thị) và xuất dưới dạng `.jpg`.

### Nhóm B: Dữ liệu TimeMark & Cơ chế Ghi đè (Override)
- **FR-004**: Hỗ trợ lấy thời gian thực, tọa độ GPS (dạng thập phân và DMS), độ chính xác (`±m`), độ cao (`m`), hướng la bàn (`Azimuth`) và tự động chuyển đổi tọa độ sang địa chỉ chữ (Reverse Geocoding).
- **FR-005**: Ẩn hoàn toàn lối vào chế độ **Ghi đè thủ công** khỏi giao diện công khai; chỉ mở **Menu ẩn** khi người dùng nhấp **4 lần liên tiếp** vào vị trí hiển thị thời gian trên thanh trạng thái (vùng chạm đủ nhạy trên mobile nhưng có giới hạn thời gian giữa các lần nhấp để tránh mở nhầm). Trong Menu ẩn, cho phép bật/tắt ghi đè độc lập cho từng trường: Ngày/Giờ, Tọa độ, Địa chỉ, Độ cao, Hướng la bàn, Ghi chú, Tên dự án/Logo.
- **FR-006**: Hỗ trợ chọn tọa độ trực quan (nhập số hoặc chọn trên bản đồ) và lưu/gọi lại các **Hồ sơ địa điểm (Presets)** thường dùng.

### Nhóm C: Mẫu tem, Bản đồ mini & EXIF
- **FR-007**: Cung cấp nhiều mẫu tem (Watermark Templates) với khả năng bật/tắt từng trường thông tin, đổi vị trí (4 góc), chỉnh cỡ chữ, màu sắc và độ trong suốt nền.
- **FR-008**: Hỗ trợ vẽ **Bản đồ mini** tích hợp trên tem, tự động cập nhật tâm bản đồ theo tọa độ hiện hành (thực hoặc ghi đè).
- **FR-009**: Tự động nhúng các thẻ **EXIF** (`DateTimeOriginal`, `DateTimeDigitized`, `GPSLatitude`, `GPSLongitude`, `GPSAltitude`, thông tin thiết bị tùy chọn) vào file `.jpg` xuất ra khớp với dữ liệu đang hiển thị trên tem.

### Nhóm D: Giao diện Samsung One UI 8.0 / 8.5 & Kiosk Mode
- **FR-010**: Ghim cố định thanh trạng thái (Status Bar) phong cách **Samsung One UI 8.0 / 8.5** ở cạnh trên màn hình (kiểu chữ, icon pin dạng viên thuốc đặc trưng của One UI 8, icon Wi-Fi, vạch sóng SIM, giờ góc trái).
- **FR-011**: Tự động đọc và hiển thị **mức pin thực** và **trạng thái đang sạc** của thiết bị khi trình duyệt hỗ trợ; đồng bộ giờ hiển thị theo thời gian thực hoặc theo giờ ghi đè (tùy cấu hình người dùng).
- **FR-012**: Cho phép người dùng cấu hình thủ công các biểu tượng hệ thống mà trình duyệt bị hạn chế truy cập (số vạch sóng SIM, loại mạng 5G/4G/Wi-Fi, icon chuông/Bluetooth/Vị trí) ngay bên trong Menu ẩn (hoặc phần cài đặt kín đáo) để giao diện ngoài luôn giữ sự tự nhiên.
- **FR-013**: Bố cục giao diện toàn màn hình chống cuộn/chống pull-to-refresh, cụm điều khiển chụp ảnh dưới đáy mô phỏng camera Samsung.

### Nhóm E: Đóng gói & Quản lý dữ liệu
- **FR-014**: Hỗ trợ nhập ảnh có sẵn từ thiết bị để đóng dấu tem TimeMark và ghi EXIF mới.
- **FR-015**: Cấu trúc mã nguồn tách bạch tại `/src` và tự động đóng gói thành 1 file `.html` độc lập chạy ngay tại `/product`.

---

## 4. Trường hợp biên (Edge Cases)

- **Mất kết nối mạng (Offline)**: Không lấy được địa chỉ chữ và ô bản đồ mini online. Hệ thống phải tự chuyển sang hiển thị tọa độ số + khung bản đồ mini dự phòng (hoặc ẩn khung bản đồ nếu không tải được tile) mà không làm treo thao tác chụp ảnh.
- **Người dùng từ chối quyền Camera hoặc GPS**: Hiển thị thông báo hướng dẫn cấp lại quyền rõ ràng; nếu thiếu GPS vẫn cho phép chụp bằng chế độ nhập tọa độ thủ công hoặc đóng dấu ảnh có sẵn.
- **Trình duyệt không hỗ trợ Battery API (ví dụ iOS Safari)**: Ẩn giá trị pin thực hoặc chuyển sang mức pin mặc định có thể cấu hình tay trong cài đặt Status Bar, không gây lỗi JS.
- **Không chạy trên HTTPS / localhost**: Phát hiện ngữ cảnh không an toàn (`!window.isSecureContext`) và hiển thị cảnh báo hướng dẫn cách chạy đúng để không bị trình duyệt khóa Camera/GPS.
- **Chạm nhầm vào vùng đồng hồ trên thanh trạng thái**: Bộ đếm 4 lần nhấp phải tự động reset nếu khoảng cách giữa các lần chạm vượt quá ngưỡng thời gian (ví dụ > 500–800ms giữa 2 lần chạm hoặc > 2 giây cho cả chuỗi) để tránh vô tình mở Menu ẩn khi người dùng thao tác bình thường hoặc người khác cầm máy kiểm tra.
- **Xoay màn hình dọc/ngang**: Giao diện và lớp tem phải tự cân chỉnh đúng tỷ lệ, không bị cắt chữ hoặc xoay ngược ảnh khi xuất file `.jpg`.

---

## 5. Thực thể dữ liệu chính (Key Entities)

- **TimeMarkData**: Chứa bộ dữ liệu hiển thị (chế độ `auto`/`manual` cho từng trường, timestamp, latitude, longitude, altitude, heading, address, customNote, projectCode).
- **WatermarkStyle**: Cấu hình giao diện tem (templateId, position, fontSize, opacity, showMiniMap, visibleFields, logoDataUrl).
- **StatusBarConfig**: Cấu hình thanh trạng thái One UI 8 (syncTimeWithOverride, useRealBattery, fallbackBatteryLevel, wifiEnabled, wifiBars, simCount, simBars, networkType, extraIcons).
- **LocationPreset**: Hồ sơ lưu sẵn gồm tên gợi nhớ, bộ tọa độ, địa chỉ và ghi chú mặc định.
- **CapturedPhoto**: Ảnh đã xử lý gồm dữ liệu `.jpg` (có EXIF), thumbnail xem nhanh và thời điểm tạo trong phiên.

---

## 6. Tiêu chí thành công (Success Criteria)

- **SC-001**: Mở file đơn lẻ trong `/product` trên trình duyệt Android Kiosk mất dưới 2 giây để sẵn sàng ngắm chụp, không cần cài đặt thêm công cụ phụ trợ.
- **SC-002**: 100% ảnh `.jpg` xuất ra có tem TimeMark sắc nét, không vỡ chữ khi phóng to, và đọc được đầy đủ tọa độ GPS + thời gian chụp trong trình kiểm tra EXIF chuẩn.
- **SC-003**: Thao tác chuyển từ chế độ `Tự động` sang `Ghi đè thông tin` và chụp hoàn chỉnh một bức ảnh mất dưới 15 giây với người dùng thông thường.
- **SC-004**: Thanh trạng thái One UI 8.0/8.5 hiển thị đúng `%` pin thực và giờ theo thời gian thực trên thiết bị Android hỗ trợ, giữ cố định vị trí khi thao tác chụp hoặc mở bảng cài đặt.
- **SC-005**: Mọi thay đổi mã nguồn trong `/src` đều có thể đồng bộ ra file `/product` chỉ bằng một lệnh duy nhất, đảm bảo hai phiên bản luôn khớp nhau.

---

## 7. Giả định & Giới hạn nền tảng (Assumptions & Platform Constraints)

1. **Ngữ cảnh bảo mật trình duyệt**: Camera và GPS trên điện thoại yêu cầu mở ứng dụng qua `HTTPS` hoặc `localhost` (mở trực tiếp dạng `file://` trên Android Chrome thường bị chặn quyền phần cứng).
2. **Giới hạn đọc phần cứng của Web API**: Trình duyệt Android không cung cấp API đọc số vạch sóng SIM thực tế, tên nhà mạng hay cường độ sóng Wi-Fi thực; các biểu tượng này sẽ sử dụng cấu hình do người dùng chọn trong phần Cài đặt Status Bar.
3. **Bản đồ mini & Địa chỉ**: Chức năng tự động tìm địa chỉ và tải ảnh bản đồ mini cần kết nối internet tới dịch vụ bản đồ công cộng; khi offline hệ thống sẽ dùng cơ chế dự phòng để không gián đoạn việc chụp ảnh.
