# Little Garden 1.6 · Vườn của bạn

[Chơi ngay](https://little-garden-fc90e.web.app/) trên trình duyệt hỗ trợ WebGL. Không cần đăng nhập. Mỗi địa chỉ và hồ sơ trình duyệt giữ vườn riêng. Bản web không tự chuyển tiến độ từ tệp trên máy. Nếu đã chơi 1.5, mở đúng đường dẫn cũ và đóng tab cũ trước khi cập nhật.

## Chơi trong vài phút đầu

1. Thu hai củ cà rốt chín. Bấm giọt nước để tưới, hoặc bấm Trồng cây rồi gieo vào ô đất trống. Cà rốt miễn phí.
2. Tưới một lần để bắt đầu. Mưa cũng tưới cây. Sau 1 phút có thể thu cà rốt, sau 2 phút thu lúa mì, 4 phút thu ngô, 5 phút thu cà chua, 6 phút thu đậu nành, 8 phút thu dâu và 15 phút thu bí. Phân hữu cơ giảm 25% thời gian.
3. Bấm ao vịt. Dùng hai phần cám ban đầu cho vịt và cá ăn riêng. Thu trứng sau 1 phút và cá sau 2 phút. Xay rau quả thành cám trong Chăn nuôi.
4. Giao giỏ đầu ở thẻ Nông trại với một trứng vịt và một cà rốt để nhận 28 xu. Có thể bán hàng dư hoặc mua chuồng gà.
5. Bấm đồng hồ để đổi ánh sáng và thời tiết. Mỗi chu kỳ kéo dài 40 phút. Đồng hồ sản xuất chạy theo thời gian thực, kể cả khi đóng game. Chọn Nhân vật để đổi giữa Nữ, Nam và Unknown.

## Xây và bố trí

Chọn Chăn nuôi → Xây dựng để xây mỗi loại một lần. Bấm ✥ hoặc Chăn nuôi → Bố trí vườn để chuyển chuồng, ao và đồ trang trí miễn phí. Chạm hoặc kéo trong hàng rào chính, dùng phím mũi tên để chỉnh, rồi xác nhận trên vùng xanh. Vùng đỏ đang vướng. Esc hủy. Xu xây dựng chỉ trừ khi nhân vật đến nơi. Di chuyển không mất sản phẩm.

| Công trình | Giá xây | Cám mỗi lứa | Số phút | Sản phẩm mỗi lứa | Giá bán lẻ |
|---|---:|---:|---:|---|---:|
| Ao vịt | Có sẵn | 1 | 1 | Trứng vịt | 10 |
| Cá ở ao vịt | Có sẵn | 1 | 2 | Cá chép | 28 |
| Chuồng gà | 35 | 1 | 1 | Trứng gà | 13 |
| Chuồng heo | 90 | 2 | 2 | Nấm truffle | 39 |
| Chuồng bò | 125 | 2 | 1 | Sữa bò | 25 |
| Chuồng cừu | 110 | 1 | 2 | Len cừu | 34 |
| Ao cá | 75 | 1 | 2 | Cá chép | 28 |


Ao cá riêng cho thêm một lứa cá song song với ao vịt. Mở vườn và chặt cây để tăng từ 12 lên 36 ô. Khi có 24 ô, có thể nhận đơn sỉ và giữ ô với bình đôi để tưới cả luống.

## Điều khiển và sân Noel

- WASD hoặc phím mũi tên để đi theo hướng camera, giữ Shift để chạy, Space để nhảy. Có thể đi lên luống mà không làm hỏng cây.
- Kéo chuột trái hoặc phải để xoay ngang và nghiêng. Cuộn để đổi khoảng cách. Q và R xoay từng bước 45°. C hoặc ◎ để theo nhân vật. Nút ⌂ xem toàn cảnh. Bắt đầu di chuyển sẽ tự trở về chế độ bám nhân vật.
- E, F hoặc Enter để chăm ô gần nhân vật, chặt cây đã mua hoặc mở quầy khi đến gần. Bấm ô đất từ xa để nhân vật tự đến gần rồi thao tác.
- Trên màn hình cảm ứng, dùng cần bên trái, đẩy hết để chạy, nhấn ↑ để nhảy, dùng ngón khác để xoay máy và chụm hai ngón để thu phóng.
- Kho đồ cho phép cất hoặc đặt lại thông Noel.
- Vòm lá mọc theo từng nhánh, độ nghiêng và chiều cao thay đổi theo cây. Lá và ngọn cỏ đung đưa theo các đợt gió. Vật cản trước máy ảnh mờ đi gần nhân vật.


## Mã nguồn và bản độc lập

Mở index.html để chơi từ mã nguồn. Chạy `node export.cjs` để tạo Little-Garden-Play.html, có thể chép riêng tệp này và mở ngoại tuyến. Mã Three.js và giấy phép nằm trong vendor. Dữ liệu dùng khóa localStorage littleGarden.offline.v1. Xóa dữ liệu trang sẽ mất vườn.
