# Hướng Dẫn Cài Đặt Google Sheet cho Chốt Đơn

## Bước 1: Tạo Google Sheet

1. Truy cập [Google Sheets](https://sheets.google.com)
2. Nhấn **"+ Trống"** để tạo bảng tính mới
3. Đặt tên: **"Chốt Đơn - Dữ Liệu"**

## Bước 2: Mở Apps Script

1. Trên thanh menu: **Extensions → Apps Script**
2. Xoá toàn bộ code mặc định trong editor
3. Mở file `apps-script.js` trong thư mục dự án
4. **Copy toàn bộ nội dung** → **Paste** vào Apps Script editor
5. Nhấn **Ctrl+S** (hoặc **⌘+S**) để lưu
6. Đặt tên project: **"ChotDon"**

## Bước 3: Tạo Sheet Dữ Liệu Mẫu (Tự Động)

1. Trong Apps Script editor, chọn hàm **`setupGoiCuocSheet`** từ dropdown
2. Nhấn nút ▶ **Run**
3. Lần đầu chạy sẽ yêu cầu quyền:
   - Nhấn **"Review permissions"**
   - Chọn tài khoản Google của bạn
   - Nhấn **"Advanced"** → **"Go to ChotDon (unsafe)"**
   - Nhấn **"Allow"**
4. Quay lại Google Sheet → Kiểm tra tab **"GoiCuoc"** đã có dữ liệu mẫu

## Bước 4: Deploy Web App

1. Trong Apps Script: **Deploy → New deployment**
2. Nhấn ⚙️ → Chọn **"Web App"**
3. Cài đặt:
   - **Description:** Chốt Đơn API
   - **Execute as:** **Me** (email của bạn)
   - **Who has access:** **Anyone**
4. Nhấn **"Deploy"**
5. **COPY URL** Web App (dạng `https://script.google.com/macros/s/ABC.../exec`)

## Bước 5: Cấu Hình Web App

1. Mở trang web Chốt Đơn
2. Nhấn nút **⚙️ Cài Đặt** (góc trên phải)
3. Dán **URL Web App** vào ô "Google Apps Script URL"
4. Điều chỉnh **Phí hoà mạng** nếu cần
5. Nhấn **"Lưu"**

## ✅ Hoàn Tất!

Giờ bạn có thể:
- **Thêm/sửa gói cước** trực tiếp trên Google Sheet (tab GoiCuoc)
- **Xem đơn hàng** trên Google Sheet (tab DonHang - tự tạo khi có đơn đầu tiên)
- **Chốt đơn** trên web → dữ liệu tự động lưu vào Sheet

---

## Cấu Trúc Sheet GoiCuoc

| Cột | Ý nghĩa | Giá trị |
|-----|---------|---------|
| `loai` | Loại gói | `le` hoặc `combo` |
| `ten` | Tên gói | Tên tuỳ ý |
| `gia` | Giá/tháng | Số (VNĐ) |
| `thanh_phan` | Thành phần combo | Ngăn cách bằng dấu `,` |
| `mo_ta` | Mô tả | Text |
| `trang_thai` | Trạng thái | `active` hoặc `inactive` |

> **Lưu ý:** Để ẩn gói cước, đổi `trang_thai` thành `inactive` (không cần xoá dòng).

---

## Cập Nhật Apps Script

Khi cần sửa code:
1. Mở Apps Script
2. Sửa code
3. **Deploy → Manage deployments → ✏️ Edit**
4. Chọn **"New version"**
5. Nhấn **"Deploy"**

> ⚠️ Phải tạo version mới mỗi khi sửa code, nếu không web app sẽ dùng code cũ.

---

## Xử Lý Lỗi Thường Gặp

| Lỗi | Cách sửa |
|------|---------|
| "Không kết nối được Google Sheet" | Kiểm tra URL đã đúng chưa, thử deploy lại |
| CORS error | Đảm bảo "Who has access" = Anyone |
| "Authorization required" | Chạy lại hàm trong Apps Script để cấp quyền |
| Dữ liệu không cập nhật | Deploy new version (xem phần Cập Nhật) |
