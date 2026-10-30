# 🚀 Phone Store Backend (Node.js + Express + MySQL)

Hệ thống Backend RESTful API chuẩn Enterprise dành cho Website Bán Điện Thoại.

## 🏛️ Kiến trúc hệ thống
Dự án áp dụng chặt chẽ mô hình Layered Architecture nhiều tầng phân tách độc lập:

```
Request ➔ Route ➔ Middleware ➔ Controller ➔ Service ➔ Repository ➔ Database (MySQL)
```

1. **Route (`src/routes/`)**: Định nghĩa API Endpoint và gán middleware.
2. **Middleware (`src/middlewares/`)**: Xác thực JWT Token, phân quyền Admin, Validate dữ liệu, Xử lý Upload file (Multer) và Error handling tập trung.
3. **Controller (`src/controllers/`)**: Chỉ nhận Request từ client, gọi Service xử lý và trả về chuẩn JSON response.
4. **Service (`src/services/`)**: Tầng xử lý Business Logic (mã hóa mật khẩu bcrypt, tính toán đơn giá, logic giỏ hàng, doanh thu).
5. **Repository (`src/repositories/`)**: Tầng duy nhất được phép truy vấn Database MySQL (qua Sequelize / Model).
6. **Model (`src/models/`)**: Định nghĩa Schema và quan hệ các bảng trong MySQL.
7. **Database (`database/`)**: Quản lý Migrations và Seeders nạp dữ liệu ban đầu.

---

## 🛠️ Hướng dẫn cài đặt & Chạy

### 1. Cài đặt thư viện
```bash
cd backend
npm install
```

### 2. Cấu hình Database
Tạo database MySQL: `phone_store_db`
Kiểm tra cấu hình tài khoản MySQL trong file `.env`:
```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=phone_store_db
DB_USER=root
DB_PASSWORD=
```

### 3. Chạy môi trường Development
```bash
npm run dev
```
Server sẽ khởi chạy tại: `http://localhost:5000`
