#  Premium Enterprise AI & Post-Quantum Cryptography Dashboard

Project cá nhân xây dựng hệ thống Full-stack Dashboard tích hợp ba tính năng công nghệ cốt lõi: Dự báo thời tiết thời gian thực (kèm database lưu trữ SQLite), Mô phỏng thuật toán học máy (Machine Learning) cô lập dữ liệu lỗi, và Mô phỏng quy trình mật mã mã hóa hậu lượng tử (PQC Crystals-Kyber).

---

##  Công Nghệ Sử Dụng (Tech Stack)

### 1. Frontend (Giao diện)
* **HTML5 & JavaScript (ES6+):** Xử lý logic render, chuyển tab, gọi API và vẽ biểu đồ hình sin động.
* **Tailwind CSS:** Thiết kế giao diện hiện đại theo phong cách Dark Mode và hiệu ứng mờ kính (Glassmorphic).
* **SVG Động (Scalable Vector Graphics):** Tự code thuật toán vẽ đường đồ thị trực quan hóa dữ liệu mà không cần dùng thư viện bên ngoài.

### 2. Backend (Máy chủ API)
* **Node.js & Express Server:** Xây dựng hệ thống RESTful API điều hướng luồng dữ liệu.
* **CORS Middleware:** Cho phép giao tiếp bất đối xứng xuyên nền tảng giữa Frontend và Backend.
* **OpenWeatherMap API:** Tích hợp cổng kết nối lấy dữ liệu thời tiết thực tế trên toàn thế giới.

### 3. Database (Cơ sở dữ liệu)
* **SQLite3 Engine (`:memory:`):** Khởi tạo cơ sở dữ liệu quan hệ chạy trực tiếp trên thanh RAM để tối ưu hóa tốc độ ghi và đọc bản ghi lịch sử.

---

##  Các Tính Năng Định Hướng Khét Tiếng

1.  **Full-stack Weather Real-time & Fallback Mode:** Gọi dữ liệu thời tiết trực tiếp từ API quốc tế. Nếu mất mạng hoặc API hết lượt dùng, hệ thống tự kích hoạt toán tử `Math.random()` để tự chế dữ liệu và lưu vào SQL Database như thật.
2.  **Machine Learning Simulator:** Giả lập thuật toán *Random Forest* dự báo thời tiết chuỗi thời gian và bộ lọc *Isolation Forest* để phát hiện, chấm đốm đỏ cảnh báo lỗi cảm biến khi bị tiêm mã độc/phá hoại.
3.  **Lattice-Based PQC Kyber:** Mô phỏng toán học 3 bước của quy trình đóng gói mã khóa bảo mật chống máy tính lượng tử bẻ khóa: Tạo khóa (`KeyGen`) -> Đóng gói mật mã (`Encapsulate`) -> Lọc nhiễu lượng tử giải mã (`Decapsulate`).

---

##  Hướng Dẫn Cài Đặt & Chạy Thử (Local Setup)

Để chạy được dự án này dưới máy cục bộ, máy tính của bạn cần cài đặt sẵn **Node.js** 

### Bước 1: Tải mã nguồn về máy
Bạn có thể tải file ZIP về giải nén hoặc clone bằng lệnh:
```bash
git clone <đường-link-github-của-bạn>
cd <tên-thư-mục-đồ-án>