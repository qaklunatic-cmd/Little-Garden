# Model 3D · Little Garden

Mở [Xem-animation.html](Xem-animation.html) trong dự án, chọn con vật và động tác. Kéo để xoay, cuộn để zoom. Trình xem dùng dữ liệu GLB trong ../models và thư viện ../vendor. Muốn mở riêng từng tệp trong Blender, dùng [danh sách GLB](Danh-sach.md).

Mỗi model động vật có 7 khớp và các clip idle (đứng), walk (đi), run (chạy), rest (nằm xuống), relax (nằm thư giãn), happy (vui), eat (ăn), sleep (ngủ) và wake (đứng dậy). Vịt có thêm swim. Các clip di chuyển tại chỗ. Phát rest một lần trước sleep hoặc relax rồi phát wake để trở lại idle.

Game giữ mã điều khiển theo thời gian thực trong [companions.js](../companions.js) để phối hợp ăn, ngủ, vuốt ve, nhắm mắt và ửng má. Các hiệu ứng mắt và má dùng shader riêng của game. GLB xuất ra có chuyển động xương. Unknown dùng [unknown-rig.js](../unknown-rig.js).


## Thêm model
1. Lưu thiết kế mới tại đây với tên riêng như pig-v2.glb. Giữ bản chỉnh sửa riêng để tránh ghi đè khi đồng bộ.
2. Khi tích hợp, tạo tệp chạy trong [models](../models), khai báo trong index.html và nối với mã hiển thị. Chép GLB vào đây chưa làm thay đổi game.
3. Sau khi cập nhật game, chạy `node Cap-nhat.cjs` từ thư mục này. Công cụ đọc JS chứa GLB Base64 liền mạch, ghi lại GLB trùng tên và danh sách, sao chép dữ liệu thông Noel. Tệp khác được giữ lại.

## Tài sản dựng bằng mã
- [botany.js](../botany.js) dựng cây theo giai đoạn. crop_data.js không được index.html hiện tại nạp.
- [orchard.js](../orchard.js) dựng cây ăn quả.
- [world.js](../world.js) dựng nhà, chuồng, ao và cảnh quan.

Rig.cjs là công cụ dựng clip cho bảy mẫu gốc, bỏ qua file đã có clip. Không chạy trên tài sản khác cấu trúc.
