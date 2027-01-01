NEXUS UNIFIED — HỆ THỐNG ĐIỀU HÀNH HỢP NHẤT (CHỦ TỊCH & GIÁM ĐỐC)
====================================================================

1. YÊU CẦU MÔI TRƯỜNG
   - Python 3.10 trở lên (đã kiểm tra với Python 3.11.9)
   - Các thư viện trong requirements.txt: flask, psutil

2. CÀI ĐẶT & KHỞI CHẠY
   Mở terminal tại thư mục Nexus_Unified:
     python -m venv .venv
     .venv\Scripts\python.exe -m pip install -r requirements.txt
     .venv\Scripts\python.exe server.py
   Sau đó mở trình duyệt tại: http://127.0.0.1:8765/

3. CHỨC NĂNG ĐƯỢC TÍCH HỢP
   - Mô hình trụ sở 3D 7 tầng · 28 nhân viên (tầng trệt đến tầng 6, giờ ăn trưa, ngày/đêm, xoay/zoom, họp tiến độ).
   - Chế độ điều hành Chủ tịch (Phạm Đức Việt) và Giám đốc (Khánh) dùng chung dữ liệu SQLite (nexus.db).
   - Giao việc (ưu tiên Bình thường / Gấp, hạn chót), sửa và hủy việc đang chờ, tìm kiếm & lọc nhân viên, thống kê 7 phòng ban.
   - Quy trình dự án 5 giai đoạn, gửi/chỉnh sửa/duyệt/từ chối hồ sơ kèm lịch sử xử lý chi tiết.
   - Báo cáo Daily Executive Brief (lưu SQLite), xuất CSV tiếng Việt (UTF-8 BOM) và tải báo cáo TXT.
   - Trình phát phim giới thiệu Nexus – The Future (video film.mp4 gốc) tích hợp ngay trên thanh điều hướng và trang chủ /home.
   - Trợ lý cục bộ đọc trực tiếp từ SQLite (không cần API key). Tùy chọn cấu hình OPENAI_API_KEY và OPENAI_MODEL nếu muốn dùng OpenAI API.
   - Chỉ chạy trên localhost (127.0.0.1:8765), không triển khai công khai.
