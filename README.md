# Showroom xe điện VinFast

Trang giới thiệu ô tô cho tư vấn bán hàng tại Việt Nam, viết bằng JavaScript, Vite và GSAP. Trang mở với hiệu ứng VF 9 Jet Black, sau đó vào showroom cùng mẫu xe và màu sơn. Chọn xe trên dải ảnh hoặc trong **Mẫu xe**, sau đó chọn màu. Trên điện thoại có thể vuốt ngang ảnh xe. **Nhận báo giá** hiển thị giá từng phiên bản, đường dẫn gọi điện, soạn email và nút sao chép liên kết cấu hình.

## Chạy trên máy

Dùng Node.js 22.12 trở lên và npm. Dự án đã được kiểm tra trên Node 24.

```sh
npm ci
npm run dev
```

Chạy `npm run build` để tạo thư mục tĩnh `dist/`. Dùng `npm run preview` để xem thử bản build. Khi triển khai, đưa toàn bộ nội dung `dist/` lên máy chủ HTTPS để trình duyệt hỗ trợ sao chép liên kết.

## Hiệu ứng mở đầu VF 9

Cuộn xuống, vuốt lên hoặc nhấn phím mũi tên xuống để bắt đầu. Khi VF 9 hiện đầy đủ, trang tự chuyển vào Tổng quan sau khoảng nửa giây. Chạm nhẹ vào cảnh xe hoặc vuốt lên để chuyển ngay. Trang chờ nếu đang mở hộp thoại hoặc chuyển sang thẻ khác. Các thao tác cuộn trong lúc xe hình thành, kể cả quán tính và thao tác kéo dài đến khi xe hiện đủ, đều bị bỏ qua. Khi chọn liên kết điều hướng từ đầu, trang mở mục đã chọn sau khi hoàn tất hiệu ứng.

Khi chuyển cảnh xong, phần mở đầu được gỡ khỏi trang. Cuộn ngược hoặc chọn mũi tên ở chân trang sẽ về Tổng quan. Nhấn logo VinFast ở đầu hoặc cuối trang để tải lại phần mở đầu. Nếu đi từ phần mở đầu vào showroom, nút Quay lại của trình duyệt cũng tải lại hiệu ứng. Các lần đổi mẫu xe, màu sơn và mục trong showroom sử dụng cùng một mục lịch sử.

- `src/arrival.js` quản lý thao tác, chuyển cảnh và hiệu ứng lộ thân xe từ dưới lên bằng ảnh VF 9 Jet Black của showroom.
- `src/mercury.js` dựng chất lỏng, giọt bắn, gai và khung gầm bằng Three.js. `src/sculpt.js` tạo khối bàn tay theo vị trí các đốt ngón và tạo chữ V có cạnh vát. Phản chiếu thay đổi theo con trỏ.
- `src/software.js` vẽ các khối 3D ở độ phân giải thấp hơn bằng Canvas 2D nếu thiết bị thiếu WebGL 2. Nếu trình duyệt mất ngữ cảnh đồ họa, CSS tiếp tục chuyển cảnh đơn giản.
- Khi bật chế độ giảm chuyển động hoặc vào liên kết trực tiếp tới một mục khác, trang bỏ qua phần mở đầu và cho cuộn bình thường.

## Cảnh khám phá VF 7

Mở trang từ đầu để xem ánh sáng quét qua logo. Chạm, cuộn hoặc nhấn phím để bỏ qua. Liên kết trực tiếp đến mục `#cong-nghe` sẽ vào thẳng cảnh khám phá.

Cuộn xuống để tách vỏ, tiến sát bộ pin, mô-tơ, hệ thống treo rồi lắp xe lại. Có thể cuộn ngược hoặc chọn từng mốc. Bật chế độ giảm chuyển động của thiết bị để chuyển bằng nút, bỏ qua phần mở đầu và rút gọn chiều dài trang.

- `src/technology.js` điều khiển các cảnh và đường chỉ từ bộ phận tới phần giải thích bằng GSAP ScrollTrigger.
- `src/powertrain.js` dựng cụm truyền động minh họa bằng Three.js khi phần Công nghệ vào màn hình. Thân xe và cản trước là hai lớp ảnh. Trình duyệt thiếu WebGL 2 dùng ảnh tách lớp có phóng to.
- Mô hình minh họa nguyên lý hoạt động, không dùng để tra cứu kỹ thuật hoặc xác định trang bị của từng phiên bản.

## Nhận liên hệ về đúng nhân viên bán hàng

Sao chép `.env.example` thành `.env.local` và điền các giá trị công khai. Khởi động lại Vite hoặc build lại sau khi thay đổi. Không đưa khóa bí mật vào biến có tiền tố `VITE_`.

| Biến | Nếu bỏ trống |
| --- | --- |
| `VITE_SALES_PHONE` | Tổng đài VinFast 1900 23 23 89 |
| `VITE_SALES_EMAIL` | support.vn@vinfastauto.com |
| `VITE_TEST_DRIVE_URL` | Biểu mẫu lái thử VinFast, có mã mẫu xe nếu hãng cung cấp |

Email chỉ được soạn sẵn cùng mẫu xe và màu. Khách tự gửi trong ứng dụng thư. Trang không lưu thông tin cá nhân và không tự chuyển dữ liệu cho CRM. Link cấu hình có dạng `?xe=vf7&mau=3` với chỉ số màu bắt đầu từ 0.

## Dữ liệu tham khảo

Danh mục lấy từ [VinFast Việt Nam](https://vinfastauto.com/vn_vi). Trường `url` trong [src/cars.json](src/cars.json) dẫn đến từng trang sản phẩm. Ưu tiên thông số bản khởi điểm trên trang chi tiết khi trang chủ nêu quãng đường tối đa của bản khác. Ví dụ [VF 7 Eco](https://vinfastauto.com/vn_vi/dat-coc-xe-dien-vf7) dùng mốc 440 km. VF 9 dùng WLTP, các xe còn lại dùng NEDC. VF Wild là bán tải điện mở rộng phạm vi bằng máy phát chạy xăng, chỉ hiển thị quãng đường chạy điện.

Có 18 mục tính riêng các thế hệ và phiên bản có trang sản phẩm riêng. Tổng 100 phối màu trên 16 mục có bảng chọn màu. Màu thân và màu nóc khác nhau được tính là một phối màu.

| Mẫu | Số phối màu | Mẫu | Số phối màu |
| --- | ---: | --- | ---: |
| VF 2 | 8 | VF 3 | 7 |
| VF 5 | 6 | VF 5 Premium | 6 |
| VF 6 | 5 | VF 6 Mới | 5 |
| VF 7 | 5 | VF MPV 7 | 6 |
| VF 8 | 4 | VF 8 Thế hệ mới | 12 |
| VF 9 | 7 | VF Wild | Liên hệ |
| Minio Green | 12 | Herio Green | 4 |
| VF 5 Green | 5 | Nerio Green | Liên hệ |
| VF Limo Green | 4 | EC Van | 4 |

Giá và màu là dữ liệu tĩnh. Xác nhận lại với đại lý trước khi báo giá. Khi cập nhật, lưu ảnh WebP trong `public/cars/` theo tên `<id>-<chỉ số màu>.webp`, `<id>-thumb.webp` và `<id>-inside.webp` nếu có nội thất. Giữ nguyên thứ tự màu cũ để liên kết đã gửi vẫn đúng. Mã mô phỏng màu trên nút nằm trong `src/showroom.js`.

Ảnh sản phẩm và logo lấy từ VinFast Việt Nam. Kiểm tra quyền sử dụng thương hiệu và ảnh trước khi chạy quảng cáo. Nền studio và hình tách lớp được tạo bằng AI. Hình tách lớp chỉ minh họa nguyên lý, không phải bản vẽ kỹ thuật của hãng.

## Kiểm thử

```sh
npx playwright install chromium
npm test
```

Nếu đã có Chromium, có thể chạy `CHROMIUM_PATH=/usr/bin/chromium npm test` trên Linux. Bài kiểm thử tự build và chạy máy chủ tạm, duyệt toàn bộ màu, kiểm tra chế độ giảm chuyển động, thao tác di động, chuyển màu khi ảnh tải chậm, sao chép liên kết, bảng so sánh và cuộn qua các cảnh 3D, bao gồm trường hợp trình duyệt tắt WebGL.
