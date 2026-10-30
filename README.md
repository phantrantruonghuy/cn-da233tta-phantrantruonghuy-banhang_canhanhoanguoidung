# 📱 Hệ Thống Website Bán Điện Thoại & Phụ Kiện – Thế Giới Di Động

> **Đồ Án Chuyên Ngành** — Hệ thống thương mại điện tử chuyên doanh Điện thoại & Phụ kiện chính hãng, tích hợp **Hệ thống Cá nhân hóa & Gợi ý sản phẩm thông minh (User Personalization & Recommendation System)**, xây dựng theo kiến trúc **Client–Server (RESTful API)** với **Node.js, Express, Sequelize ORM và MySQL**.

---

## 📑 Mục lục

1. [Giới thiệu tổng quan](#-giới-thiệu-tổng-quan)
2. [Kiến trúc hệ thống](#-kiến-trúc-hệ-thống)
3. [Công nghệ sử dụng](#-công-nghệ-sử-dụng)
4. [Cấu trúc thư mục dự án](#-cấu-trúc-thư-mục-dự-án)
5. [Tính năng chính](#-tính-năng-chính)
6. [Thiết kế Cơ sở dữ liệu (12 Bảng MySQL)](#-thiết-kế-cơ-sở-dữ-liệu-12-bảng-mysql)
7. [Danh sách RESTful API Endpoints](#-danh-sách-restful-api-endpoints)
8. [Hướng dẫn cài đặt & Khởi chạy](#-hướng-dẫn-cài-đặt--khởi-chạy)
9. [Tài khoản dùng thử (Seed Data)](#-tài-khoản-dùng-thử-seed-data)
10. [Tài liệu chi tiết từng phân hệ](#-tài-liệu-chi-tiết-từng-phân-hệ)

---

## 🌐 Giới thiệu tổng quan

Dự án mô phỏng toàn diện quy trình vận hành của hệ thống bán lẻ **Thế Giới Di Động**, bao gồm hai phân hệ độc lập kết nối qua chuẩn RESTful API:

* **Phân hệ Khách hàng (`frontend/`)**: Giao diện mua sắm trực quan, tìm kiếm & bộ lọc đa tiêu chí, giỏ hàng, đặt hàng đa phương thức thanh toán, tra cứu hóa đơn và đặc biệt là **hệ thống gợi ý sản phẩm cá nhân hóa** (giải quyết bài toán Cold-Start bằng khảo sát 6 câu hỏi khi mới truy cập và gợi ý dựa trên hành vi lịch sử xem, danh sách yêu thích, ngân sách/thương hiệu ưu tiên).
* **Phân hệ Quản trị (`frontend/admin/` & `backend/`)**: Bảng điều khiển thống kê doanh thu, quản lý sản phẩm, phụ kiện, đơn hàng, khách hàng, kiểm duyệt đánh giá và cấu hình giao diện toàn hệ thống, bảo vệ bằng xác thực **JWT (JSON Web Token)** tách biệt giữa User và Admin.

---

## 🏛️ Kiến trúc hệ thống

Hệ thống Backend áp dụng chặt chẽ mô hình **Layered Architecture (Kiến trúc phân tầng)**:

```text
Client (Frontend HTML/CSS/JS)
   │  HTTP Request (Fetch API + Bearer JWT Token)
   ▼
Route (src/routes/) ➔ Middleware (Auth, Role, Validator, Multer, Error)
   │
   ▼
Controller (src/controllers/) ➔ Tiếp nhận Request & trả chuẩn JSON Response
   │
   ▼
Service (src/services/) ➔ Xử lý nghiệp vụ (Business Logic, Bcrypt, Gợi ý, Đơn hàng)
   │
   ▼
Repository (src/repositories/) ➔ Truy vấn dữ liệu qua Sequelize ORM Models
   │
   ▼
Database MySQL (phone_store_db - 12 Bảng)
```

---

## 🛠️ Công nghệ sử dụng

### 1. Backend (`backend/`)
* **Runtime & Framework**: Node.js, Express.js (`^4.19.2`)
* **Cơ sở dữ liệu & ORM**: MySQL 8.0+ / MariaDB (`mysql2`), Sequelize ORM (`^6.37.3`)
* **Bảo mật & Xác thực**: `jsonwebtoken` (JWT tách riêng khóa User & Admin), `bcryptjs` (băm mật khẩu), `helmet`, `cors`
* **Kiểm tra dữ liệu & Upload**: `express-validator`, `multer` (upload ảnh đại diện & sản phẩm)
* **Testing & Dev Tools**: `jest`, `supertest`, `nodemon`, `morgan`, `dotenv`

### 2. Frontend (`frontend/`)
* **Ngôn ngữ & Giao diện**: HTML5, CSS3 (Custom Variables, Responsive Layout), JavaScript (ES6+)
* **UI Framework & Thư viện**: Bootstrap 5.3.0, Font Awesome 6.4.0, Swiper.js 10
* **Kiến trúc Client**: Tách biệt tầng giao tiếp API (`js/services/http-client.js`, `auth.service.js`, `product.service.js`, `personalization.service.js`, `order.service.js`,...), các Component dùng chung (`header.js`, `footer.js`, `product-cards.js`) và logic từng trang (`js/pages/`).

### 3. Công cụ Phân tích & Thiết kế hệ thống (`backend/database/powerdesigner/`)
* Bộ script SQL & VBScript tự động sinh mô hình **ERD 12 bảng (PDM)**, **Use Case Diagram** và **Activity Diagram (OOM)** trực tiếp trong phần mềm **SAP/Sybase PowerDesigner**.

---

## 📁 Cấu trúc thư mục dự án

```text
DoAnChuyenNganh_2027/
├── backend/                                # PHÂN HỆ BACKEND (Node.js + Express + MySQL)
│   ├── database/
│   │   ├── database.sql                    # File SQL hợp nhất khởi tạo toàn bộ 12 bảng
│   │   ├── migrations/                     # Các file SQL migration theo giai đoạn
│   │   ├── powerdesigner/                  # Script tự động vẽ ERD, UseCase, Activity trên PowerDesigner
│   │   └── seeders/
│   │       └── initial.seeder.js           # Dữ liệu mẫu (User, Admin, Sản phẩm, Phụ kiện, Cá nhân hóa)
│   ├── scripts/
│   │   ├── migrate.js                      # Script tự động tạo DB & nạp schema từ database.sql
│   │   └── seed.js                         # Script nạp dữ liệu mẫu vào MySQL
│   ├── src/
│   │   ├── config/                         # Cấu hình môi trường (app.config.js) & kết nối Sequelize (db.config.js)
│   │   ├── constants/                      # Hằng số mã trạng thái HTTP, vai trò, trạng thái đơn hàng
│   │   ├── controllers/                    # Tầng điều khiển (auth, product, accessory, order, review, admin, personalization...)
│   │   ├── middlewares/                    # Xác thực JWT, phân quyền Admin, validate dữ liệu, upload ảnh, xử lý lỗi
│   │   ├── models/                         # 12 Sequelize Models & định nghĩa quan hệ (Associations)
│   │   ├── repositories/                   # Tầng truy vấn CSDL & thuật toán gợi ý cá nhân hóa
│   │   ├── routes/                         # Định tuyến API (/api/auth, /api/products, /api/personalization...)
│   │   ├── services/                       # Tầng xử lý logic nghiệp vụ
│   │   ├── utils/                          # Tiện ích chuẩn hóa ApiResponse, ApiError, Logger
│   │   ├── validators/                     # Bộ quy tắc kiểm tra dữ liệu đầu vào
│   │   ├── app.js                          # Khởi tạo Express App & Middlewares
│   │   └── server.js                       # Entry point khởi chạy HTTP Server & kết nối MySQL
│   ├── tests/                              # Unit test & Integration test (Jest / Supertest)
│   ├── .env.example                        # File mẫu cấu hình biến môi trường
│   ├── Dockerfile                          # Cấu hình đóng gói Docker cho Backend
│   └── package.json
│
├── frontend/                               # PHÂN HỆ FRONTEND (Client & Admin UI)
│   ├── index.html                          # Trang chủ cửa hàng (Banner, Flash Sale, Gợi ý cá nhân hóa)
│   ├── pages/                              # Các trang dành cho Khách hàng
│   │   ├── sanpham.html                    # Danh sách sản phẩm, tìm kiếm & lọc đa tiêu chí
│   │   ├── chitiet.html                    # Chi tiết điện thoại, thông số kỹ thuật, đánh giá
│   │   ├── chitiet-phukien.html            # Chi tiết phụ kiện
│   │   ├── giohang.html                    # Giỏ hàng & áp mã giảm giá
│   │   ├── checkout.html                   # Đặt hàng & chọn phương thức thanh toán
│   │   ├── order-success.html              # Xác nhận đặt hàng thành công
│   │   ├── kiem-tra-hoa-don.html           # Tra cứu trạng thái đơn hàng / hóa đơn
│   │   ├── login.html                      # Đăng nhập & Đăng ký khách hàng
│   │   ├── account.html                    # Quản lý hồ sơ, sổ địa chỉ, yêu thích, lịch sử xem, thông báo
│   │   ├── danhgia.html                    # Trang tổng hợp đánh giá khách hàng
│   │   ├── lienhe.html                     # Liên hệ & hệ thống showroom
│   │   └── ...                             # Các trang chính sách bảo hành, đổi trả, bảo mật, hướng dẫn
│   ├── admin/                              # Khu vực dành riêng cho Quản trị viên
│   │   ├── index.html                      # Dashboard thống kê, quản lý Sản phẩm, Đơn hàng, Khách hàng, Đánh giá
│   │   ├── login.html                      # Đăng nhập Admin (hỗ trợ tài khoản & Google OAuth Admin)
│   │   └── so-do-he-thong.html             # Sơ đồ kiến trúc hệ thống trực quan
│   ├── css/                                # Hệ thống Stylesheet phân chia theo base, layouts, components, pages
│   ├── js/                                 # Mã nguồn JavaScript (services, core, components, pages)
│   └── images/                             # Tài nguyên hình ảnh banner & sản phẩm
│
└── README.md                               # Tài liệu tổng quan dự án (File hiện tại)
```

---

## ✨ Tính năng chính

### 🛒 1. Phân hệ Khách hàng (E-Commerce Core)
* **Tìm kiếm & Bộ lọc thông minh**: Lọc theo thương hiệu (Apple, Samsung, Xiaomi, OPPO...), khoảng giá, dung lượng RAM, bộ nhớ trong (ROM), sắp xếp theo giá / độ phổ biến.
* **Giỏ hàng & Thanh toán**: Thêm/sửa/xóa sản phẩm & phụ kiện, tính tiền tự động, áp mã giảm giá, hỗ trợ nhiều phương thức thanh toán (`cod`, `banking`, `momo`, `card`, `vnpay`, `zalopay`).
* **Tra cứu đơn hàng**: Theo dõi tiến trình đơn hàng (`pending` ➔ `processing` ➔ `shipping` ➔ `completed` / `cancelled`) theo mã đơn hoặc lịch sử tài khoản.
* **Đánh giá & Bình luận**: Gửi đánh giá sao (1–5 sao) và nhận xét thực tế cho từng sản phẩm.

### 🎯 2. Phân hệ Cá nhân hóa & Gợi ý sản phẩm (Personalization System)
* **Khảo sát nhu cầu thông minh (Cold-Start Survey 6 câu hỏi)**: Thu thập mục đích sử dụng, hãng yêu thích, ngân sách, cấu hình RAM/ROM, kích thước màn hình và phụ kiện quan tâm để gợi ý ngay lập tức cho khách mới.
* **Gợi ý cá nhân hóa đa tầng (Hybrid Recommendation)**: Kết hợp dữ liệu khảo sát, lịch sử duyệt sản phẩm (`user_browsing_history`), danh sách yêu thích (`user_wishlists`) và độ phổ biến (`view_count`, `best_selling`).
* **Tiện ích tài khoản cá nhân**:
  * Quản lý **Sổ địa chỉ nhận hàng** (`user_addresses`) với thiết lập địa chỉ mặc định (Nhà riêng / Văn phòng).
  * Quản lý **Danh sách yêu thích** (`user_wishlists`) và **Lịch sử xem gần đây**.
  * Quản lý **Sở thích & Giao diện** (`user_preferences`) và **Hộp thư thông báo cá nhân** (`user_notifications`).

### 🛡️ 3. Phân hệ Quản trị viên (Admin Portal)
* **Thống kê tổng quan**: Theo dõi tổng doanh thu, số lượng đơn hàng, sản phẩm và khách hàng.
* **Quản lý danh mục**: Thêm mới, chỉnh sửa, ẩn/hiện điện thoại và phụ kiện, tải ảnh lên server.
* **Quản lý đơn hàng & Khách hàng**: Duyệt và cập nhật trạng thái đơn hàng, quản lý danh sách người dùng.
* **Kiểm duyệt đánh giá & Cấu hình**: Duyệt/từ chối bình luận của khách hàng, thay đổi thông tin liên hệ và cấu hình website.

---

## 🗄️ Thiết kế Cơ sở dữ liệu (12 Bảng MySQL)

Cơ sở dữ liệu **`phone_store_db`** gồm **12 bảng** chuẩn hóa (InnoDB, `utf8mb4_unicode_ci`):

| STT | Tên bảng | Nhóm | Mô tả chức năng |
|:---:|---|---|---|
| 1 | `users` | Lõi TMĐT | Lưu thông tin tài khoản, mật khẩu băm bcrypt, phân quyền (`user`/`admin`) và trạng thái khảo sát |
| 2 | `products` | Lõi TMĐT | Thông tin điện thoại, giá bán, khuyến mãi, RAM/ROM, thông số JSON (`specs`), lượt xem |
| 3 | `accessories` | Lõi TMĐT | Thông tin phụ kiện (tai nghe, cáp sạc, ốp lưng, pin dự phòng...) |
| 4 | `orders` | Lõi TMĐT | Thông tin đơn đặt hàng, người nhận, phương thức & trạng thái thanh toán/giao hàng |
| 5 | `order_items` | Lõi TMĐT | Chi tiết từng sản phẩm, đơn giá và số lượng trong đơn hàng |
| 6 | `reviews` | Lõi TMĐT | Đánh giá sao (1–5) và bình luận sản phẩm kèm trạng thái kiểm duyệt |
| 7 | `settings` | Lõi TMĐT | Lưu trữ cấu hình hệ thống dạng `key` – `value` |
| 8 | `user_addresses` | Cá nhân hóa | Sổ địa chỉ nhận hàng cá nhân (hỗ trợ nhiều địa chỉ & đặt mặc định) |
| 9 | `user_wishlists` | Cá nhân hóa | Danh sách sản phẩm yêu thích của từng người dùng |
| 10 | `user_browsing_history` | Cá nhân hóa | Lịch sử xem sản phẩm, số lần xem (`view_count`) và thời điểm xem gần nhất |
| 11 | `user_preferences` | Cá nhân hóa | Lưu hãng yêu thích, ngân sách, dữ liệu khảo sát 6 câu hỏi (`survey_data`), chế độ sáng/tối |
| 12 | `user_notifications` | Cá nhân hóa | Hộp thư thông báo cá nhân (đơn hàng, khuyến mãi, hệ thống) và trạng thái đã đọc |

---

## 🔌 Danh sách RESTful API Endpoints

Base URL mặc định: `http://localhost:5000/api`

| Module | Endpoint chính | Mô tả |
|---|---|---|
| **Health Check** | `GET /api/health` | Kiểm tra trạng thái hoạt động của Server |
| **Auth** | `POST /api/auth/register`<br>`POST /api/auth/login`<br>`POST /api/auth/admin-login`<br>`GET, PUT /api/auth/profile`<br>`PUT /api/auth/change-password` | Đăng ký, đăng nhập Khách hàng / Admin, xem & cập nhật hồ sơ, đổi mật khẩu |
| **Products** | `GET /api/products`<br>`GET /api/products/hot`<br>`GET /api/products/discount`<br>`GET /api/products/best-seller`<br>`GET /api/products/:id`<br>`POST, PUT, DELETE /api/products/:id` | Lấy danh sách, lọc sản phẩm nổi bật/giảm giá/bán chạy, xem chi tiết & CRUD (Admin) |
| **Accessories** | `GET /api/accessories`<br>`GET /api/accessories/:id`<br>`POST, PUT, DELETE /api/accessories/:id` | Danh sách, chi tiết phụ kiện & CRUD (Admin) |
| **Orders** | `POST /api/orders`<br>`GET /api/orders/track`<br>`GET /api/orders/my-orders`<br>`GET /api/orders/:id` | Tạo đơn hàng mới, tra cứu vận đơn, xem lịch sử đơn hàng cá nhân |
| **Personalization** | `GET /api/personalization/recommendations`<br>`GET /api/personalization/recommendations/popular`<br>`POST /api/personalization/recommendations/survey`<br>`GET, POST, PUT, DELETE /api/personalization/addresses`<br>`GET, POST /api/personalization/wishlist/...`<br>`GET, POST, DELETE /api/personalization/history`<br>`GET, PUT /api/personalization/preferences`<br>`GET, PATCH /api/personalization/notifications` | Hệ thống gợi ý sản phẩm, khảo sát 6 câu hỏi, quản lý sổ địa chỉ, yêu thích, lịch sử xem, sở thích và thông báo *(hỗ trợ đồng thời qua alias `/api/user/...`)* |
| **Reviews** | `GET /api/reviews/product/:productId`<br>`POST /api/reviews`<br>`PATCH /api/reviews/:id/status` | Xem đánh giá theo sản phẩm, gửi đánh giá mới, duyệt đánh giá (Admin) |
| **Admin** | `GET /api/admin/stats`<br>`GET, DELETE /api/admin/customers`<br>`GET /api/admin/orders`<br>`PATCH /api/admin/orders/:id/status`<br>`PUT /api/admin/settings` | Thống kê tổng quan, quản lý khách hàng, cập nhật trạng thái đơn hàng, lưu cấu hình |

---

## 🚀 Hướng dẫn cài đặt & Khởi chạy

### Yêu cầu môi trường
* **Node.js** >= 18.x
* **MySQL Server** >= 8.0 (hoặc XAMPP / Laragon / MySQL Workbench đang mở cổng `3306`)
* Trình duyệt web & tiện ích **Live Server** trên VS Code (chạy cổng `5500`)

### Bước 1: Cấu hình & Khởi chạy Backend

1. Di chuyển vào thư mục `backend` và cài đặt các gói thư viện:
   ```bash
   cd backend
   npm install
   ```

2. Kiểm tra file cấu hình `.env` (hoặc tạo từ `.env.example`):
   ```env
   NODE_ENV=development
   PORT=5000
   HOST=localhost

   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=phone_store_db
   DB_USER=root
   DB_PASSWORD=
   DB_DIALECT=mysql

   CLIENT_URL=http://localhost:5500,http://127.0.0.1:5500
   ```

3. Khởi tạo Cơ sở dữ liệu (tự động tạo DB `phone_store_db` và nạp toàn bộ 12 bảng từ `database/database.sql`):
   ```bash
   npm run db:migrate
   ```

4. Nạp dữ liệu mẫu ban đầu (Tài khoản Admin/User, sản phẩm, phụ kiện, dữ liệu cá nhân hóa):
   ```bash
   npm run db:seed
   ```

5. Khởi chạy Server Backend ở chế độ Development:
   ```bash
   npm run dev
   ```
   > Server sẽ chạy tại: `http://localhost:5000` (Kiểm tra nhanh tại: `http://localhost:5000/api/health`)

### Bước 2: Khởi chạy Frontend

1. Mở thư mục dự án trên **VS Code**.
2. Nhấp chuột phải vào file `frontend/index.html` ➔ Chọn **"Open with Live Server"** (mặc định chạy ở địa chỉ `http://127.0.0.1:5500/frontend/index.html` hoặc `http://localhost:5500`).
3. Trang quản trị Admin truy cập tại: `frontend/admin/login.html`.

---

## 🔑 Tài khoản dùng thử (Seed Data)

Sau khi chạy lệnh `npm run db:seed`, bạn có thể đăng nhập bằng các tài khoản mặc định sau:

| Vai trò | Email đăng nhập | Số điện thoại | Mật khẩu | Trang đăng nhập |
|---|---|---|---|---|
| **Quản trị viên (Admin)** | `admin@thegioididong.com` | `0900000000` | `admin123` | `frontend/admin/login.html` |
| **Khách hàng (User)** | `khachhang@gmail.com` | `0987654321` | `user123` | `frontend/pages/login.html` |

---

## 📚 Tài liệu chi tiết từng phân hệ

Để xem hướng dẫn chuyên sâu cho từng phần, vui lòng tham khảo thêm:
* 📖 [Tài liệu chi tiết Backend (`backend/README.md`)](./backend/README.md)
* 📖 [Tài liệu chi tiết Frontend (`frontend/README.md`)](./frontend/README.md)

