# Little Garden • Giữ vườn qua các lần cập nhật

## Thiết lập một lần trên thiết bị có vườn chính

1. Mở đúng vườn cũ, kiểm tra số xu, ngày chơi và ruộng trước khi bật đồng bộ. Nếu thấy vườn mới, quay lại đúng trình duyệt, hồ sơ và địa chỉ cũ.
2. Vào **☁ Bạn bè → ☁ Đồng bộ → Bật lưu Firebase**. Nếu đã bật, chọn **Xem mã đồng bộ riêng**.
3. Chọn **Chép mã** và cất mã 48 ký tự trong trình quản lý mật khẩu. Ai có mã đều có thể sửa vườn. Chỉ gửi link mời bạn bè để ghé thăm.
4. Chọn **Đồng bộ ngay**, chờ **Đã đồng bộ · bản …**. Nếu báo lỗi, giữ nguyên dữ liệu trên máy và kiểm tra kết nối. Không cần tạo tài khoản riêng.

## Mỗi lần cập nhật

- Đợi đồng bộ xong, đóng các tab game cũ. Chỉ chơi một thiết bị tại một thời điểm.
- Bản web dùng cùng [địa chỉ](https://little-garden-fc90e.web.app/), trình duyệt và hồ sơ. Mở lại, nhấn Ctrl+F5 nếu vẫn thấy số phiên bản cũ.
- Bản ngoại tuyến mở đúng tệp Little-Garden-Play.html trong cùng thư mục. Không đổi tên hoặc chuyển thư mục khi chưa có bản lưu Firebase. Tệp HTML và ZIP chứa trò chơi, không chứa vườn cá nhân. Bản web và tệp HTML có vùng lưu riêng.
- Tránh cửa sổ riêng tư và thao tác xóa dữ liệu trang. Nếu chỉ chơi trên máy, mất dữ liệu trình duyệt có thể mất cả bản sao cục bộ.
- Từ v2.1.0, khi mở phiên bản khác trên cùng vùng lưu, game cố lưu một bản trước cập nhật nếu đã có vườn và còn dung lượng. Chỉ giữ lần gần nhất, thay thế ở lần đổi phiên bản tiếp theo. Tuyết và dấu chân là hiệu ứng tạm.

## Khi thấy vườn trắng hoặc đổi máy

- Nếu có mã, chọn **Bạn bè → Đồng bộ → Mở vườn từ thiết bị khác**. Dán mã, bấm **Kiểm tra**, đối chiếu ngày, xu và số ô rồi mới chọn **Mở vườn**. Không bật lưu mới trên vườn trắng để tìm vườn cũ.
- Nếu vườn bị lỗi ngay sau cập nhật, trên máy cũ vào **Đồng bộ → Khôi phục trước cập nhật** nếu có. Xem ngày và xu trước khi xác nhận. Game sao lưu vườn hiện tại, tạm ngắt đồng bộ và tải lại. Có thể chọn **Khôi phục bản trước trên máy** để quay lại. Kiểm tra rồi bật lại Firebase cho vườn đã khôi phục và giữ mã mới.
- Khi có xung đột, chỉ chọn **Giữ máy này** nếu chắc chắn muốn thay dữ liệu Firebase bằng vườn hiện tại. Nếu bản đúng ở Firebase, chọn **Mở bản Firebase**.

## Khi phát hành phiên bản mới

Giữ nguyên địa chỉ Hosting, dự án Firebase, đường dẫn saves, khóa littleGarden.offline.v1 và tiền tố lg17. Đổi số phiên bản trong tiêu đề, nhãn game và hằng saveRelease. Kiểm thử nâng cấp trên bản sao dữ liệu trước khi phát hành.
