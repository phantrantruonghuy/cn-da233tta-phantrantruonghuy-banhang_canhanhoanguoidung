# 📱 Hệ Thống Website Bán Điện Thoại & Phụ Kiện – TH Tech

> **Đồ Án Chuyên Ngành** — Hệ thống thương mại điện tử chuyên doanh Điện thoại & Phụ kiện chính hãng, tích hợp **Hệ thống Cá nhân hóa & Gợi ý sản phẩm AI Hybrid (Node.js + Python Flask / Scikit-learn)**, **Giỏ hàng đồng bộ Database (`cart_items`)** và **Thanh toán mã QR động VietQR (EMVCo / NAPAS + Webhook đối soát tự động)**, xây dựng theo kiến trúc **Client–Server (RESTful API)** với **Node.js, Express, Sequelize ORM, MySQL và Python**.

---

## 📑 Mục lục

1. [Giới thiệu tổng quan](#-giới-thiệu-tổng-quan)
2. [Sơ đồ Use Case tổng quát](#-sơ-đồ-use-case-tổng-quát)
3. [Kiến trúc hệ thống](#-kiến-trúc-hệ-thống)
4. [Công nghệ sử dụng](#-công-nghệ-sử-dụng)
5. [Cấu trúc thư mục dự án](#-cấu-trúc-thư-mục-dự-án)
6. [Tính năng chính](#-tính-năng-chính)
7. [Thiết kế Cơ sở dữ liệu (13 Bảng MySQL)](#-thiết-kế-cơ-sở-dữ-liệu-13-bảng-mysql)
8. [Danh sách RESTful API Endpoints](#-danh-sách-restful-api-endpoints)
9. [Hướng dẫn cài đặt & Khởi chạy](#-hướng-dẫn-cài-đặt--khởi-chạy)
10. [Phương thức đăng nhập & Tài khoản dùng thử](#-phương-thức-đăng-nhập--tài-khoản-dùng-thử)

---

## 🌐 Giới thiệu tổng quan

Dự án xây dựng toàn diện quy trình vận hành cho hệ thống bán lẻ điện thoại & phụ kiện **TH Tech**, gồm 3 phân hệ phối hợp qua chuẩn RESTful API:

* **Phân hệ Khách hàng (`frontend/`)**: Giao diện mua sắm trực quan, tìm kiếm & bộ lọc đa tiêu chí, **giỏ hàng đồng bộ Database (`cart_items`)** theo tài khoản, đặt hàng đa phương thức kèm **mã VietQR động tự điền số tiền & nội dung chuyển khoản**, tra cứu hóa đơn, hủy đơn hàng và nhận **gợi ý sản phẩm cá nhân hóa** (khảo sát Cold-Start 6 câu hỏi + gợi ý Hybrid từ hành vi xem, yêu thích và lịch sử mua).
* **Phân hệ Quản trị & Backend API (`frontend/admin/` & `backend/`)**: Bảng điều khiển thống kê doanh thu, quản lý sản phẩm, phụ kiện, đơn hàng, xác nhận thanh toán VietQR / hoàn tiền hủy đơn, chuông thông báo real-time (SSE), giám sát & mô phỏng 3 bộ lọc gợi ý AI, kiểm duyệt đánh giá và cấu hình hệ thống, bảo vệ bằng xác thực **JWT tách biệt User/Admin** và **Google OAuth 2.0**.
* **Dịch vụ Gợi ý AI (`ai_recommender/`)**: Microservice Python (Flask + Pandas + Scikit-learn) triển khai **Weighted Hybrid Recommendation** kết hợp **User-Based Collaborative Filtering (Cosine Similarity)**, **Content-Based Filtering (TF-IDF + Cosine Similarity)** và **Popularity-Based**, hỗ trợ huấn luyện và xuất báo cáo đánh giá mô hình.

---

## 🧩 Sơ đồ Use Case tổng quát

```mermaid
flowchart LR
    Guest(["👤 Khách vãng lai (Guest)"])
    Customer(["👤 Khách hàng (Đã đăng nhập)"])
    Admin(["🛡️ Quản trị viên (Admin)"])

    Customer -. "Kế thừa" .-> Guest

    subgraph System["Hệ Thống Website Bán Điện Thoại & Phụ Kiện – TH Tech"]
        direction TB

        subgraph PublicGroup["Công khai & Xác thực"]
            UC1(["Xem Trang chủ, Tìm kiếm & Lọc SP"])
            UC2(["Xem Chi tiết Điện thoại & Phụ kiện"])
            UC3(["Tra cứu Hóa đơn & Đơn hàng"])
            UC4(["Đăng ký / Đăng nhập (Email, SĐT)"])
            UC4_GG(["Đăng ký / Đăng nhập bằng Google (OAuth 2.0)"])
            UC5(["Khảo sát Cá nhân hóa (6 câu hỏi)"])
        end

        subgraph CustomerGroup["Phân hệ Khách hàng"]
            UC6(["Xem Gợi ý SP AI Hybrid (Python CF + TF-IDF)"])
            UC7(["Quản lý Giỏ hàng (Đồng bộ DB cart_items)"])
            UC8(["Đặt hàng & Thanh toán (COD / VietQR / MoMo)"])
            UC_QR(["Quét mã VietQR động & Đối soát Webhook"])
            UC9(["Theo dõi, Hủy đơn & Đánh giá SP"])
            UC10(["Quản lý Hồ sơ, Sổ địa chỉ, Yêu thích & Thông báo"])
        end

        subgraph AdminGroup["Phân hệ Quản trị viên"]
            UC11(["Đăng nhập Admin bằng Google cá nhân (Whitelist OAuth)"])
            UC12(["Xem Dashboard & Thống kê Doanh thu"])
            UC13(["Quản lý Điện thoại & Phụ kiện (CRUD)"])
            UC14(["Quản lý Đơn hàng, Xác nhận VietQR & Hoàn tiền"])
            UC15(["Nhận Thông báo Real-time (SSE)"])
            UC16(["Giám sát & Mô phỏng AI Gợi ý (3 bộ lọc)"])
            UC17(["Quản lý Khách hàng & Kiểm duyệt Đánh giá"])
            UC18(["Cấu hình Hệ thống (Settings)"])
        end

        UC4_GG -. "«extend»" .-> UC4
        UC5 -. "«extend»" .-> UC4
        UC7 -. "«include» Bắt buộc" .-> UC4
        UC8 -. "«include»" .-> UC7
        UC_QR -. "«extend»" .-> UC8
        UC12 -. "«include»" .-> UC11
        UC14 -. "«include»" .-> UC11
    end

    Guest --- UC1
    Guest --- UC2
    Guest --- UC3
    Guest --- UC4
    Guest --- UC4_GG
    Guest --- UC5

    Customer --- UC6
    Customer --- UC7
    Customer --- UC8
    Customer --- UC9
    Customer --- UC10

    UC11 --- Admin
    UC12 --- Admin
    UC13 --- Admin
    UC14 --- Admin
    UC15 --- Admin
    UC16 --- Admin
    UC17 --- Admin
    UC18 --- Admin

    classDef guest fill:#fef9c3,stroke:#a16207,color:#0f172a
    classDef auth fill:#fee2e2,stroke:#b91c1c,color:#991b1b
    classDef qr fill:#d1fae5,stroke:#0f766e,color:#065f46
    classDef admin fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef actor fill:#f1f5f9,stroke:#334155,color:#0f172a

    class UC1,UC2,UC3,UC5,UC6,UC7,UC8,UC9,UC10 guest
    class UC4,UC4_GG auth
    class UC_QR qr
    class UC11,UC12,UC13,UC14,UC15,UC16,UC17,UC18 admin
    class Guest,Customer,Admin actor
```

| Tác nhân (Actor) | Nhóm chức năng chính |
|---|---|
| **Khách vãng lai (Guest)** | Xem trang chủ, tìm kiếm & lọc sản phẩm, xem chi tiết điện thoại & phụ kiện, tra cứu hóa đơn/đơn hàng, khảo sát cá nhân hóa (Cold-Start), **đăng ký tài khoản mới hoặc đăng nhập** (bằng Email/SĐT hoặc **tài khoản Google cá nhân qua OAuth 2.0** — tự động tạo tài khoản khi đăng nhập Google lần đầu). |
| **Khách hàng (Customer)** *(kế thừa Guest)* | Nhận gợi ý sản phẩm AI Hybrid, quản lý giỏ hàng đồng bộ DB (`cart_items`), đặt hàng & thanh toán (COD / chuyển khoản VietQR động / ví MoMo), đối soát thanh toán QR, theo dõi & hủy đơn hàng, gửi đánh giá/bình luận, quản lý hồ sơ, sổ địa chỉ, yêu thích, lịch sử xem & thông báo. |
| **Quản trị viên (Admin)** | **Đăng nhập bằng tài khoản Google cá nhân được ủy quyền** (kiểm tra danh sách whitelist `ADMIN_GOOGLE_EMAILS` qua Google OAuth 2.0, hoặc tài khoản quản trị dự phòng), xem Dashboard thống kê doanh thu, CRUD điện thoại & phụ kiện (kèm upload ảnh), quản lý đơn hàng, xác nhận thanh toán VietQR & hoàn tiền hủy đơn, nhận thông báo đơn hàng real-time (SSE), giám sát & mô phỏng 3 bộ lọc gợi ý AI, quản lý khách hàng, kiểm duyệt đánh giá và cấu hình hệ thống. |

---

## 🏛️ Kiến trúc hệ thống

Hệ thống kết hợp mô hình **Layered Architecture (Kiến trúc phân tầng)** ở Backend Node.js với **Python AI Recommender Service** và **Cổng đối soát VietQR Webhook**:

```text
Client (Frontend HTML/CSS/JS + Admin Portal)
   │  HTTP Request (Fetch API + Bearer JWT / SSE Stream)
   ▼
Backend Node.js — Express API (Port 5000)
   ├── Route (src/routes/) ➔ Middleware (Auth, Admin, Validator, Multer, Error)
   ├── Controller (src/controllers/) ➔ Tiếp nhận Request & trả chuẩn JSON Response
   ├── Service (src/services/) ➔ Nghiệp vụ: Đơn hàng, Giỏ hàng DB, Gợi ý, VietQR/Webhook
   └── Repository (src/repositories/) ➔ Truy vấn qua 13 Sequelize ORM Models
          │                                       ▲
          ▼                                       │ Webhook đối soát (SePay / Casso)
Database MySQL (phone_store_db — 13 Bảng) ◄───────┴─────────┐
          ▲                                                 │
          │ Đọc dữ liệu sản phẩm & lịch sử mua (PyMySQL)    │
AI Recommender Service — Python Flask (Port 5001)           │
   └── Weighted Hybrid: 35% User-Based CF + 45% TF-IDF Content + 20% Popularity
```

---

## 🛠️ Công nghệ sử dụng

### 1. Backend (`backend/`)
* **Runtime & Framework**: Node.js, Express.js (`^4.19.2`)
* **Cơ sở dữ liệu & ORM**: MySQL 8.0+ / MariaDB (`mysql2`), Sequelize ORM (`^6.37.3`)
* **Bảo mật & Xác thực**: `jsonwebtoken` (JWT tách riêng khóa User & Admin), Google OAuth 2.0, `bcryptjs`, `helmet`, `cors`
* **Thanh toán QR & Upload**: `qrcode` (sinh mã **VietQR động** chuẩn EMVCo / NAPAS 247 + CRC-16/CCITT-FALSE), Webhook đối soát SePay / Casso, `multer` (upload ảnh vào `src/.uploads/`), `express-validator`
* **Testing & Dev Tools**: `jest`, `supertest`, `nodemon`, `morgan`, `dotenv`

### 2. Dịch vụ AI Gợi ý sản phẩm (`ai_recommender/`)
* **Ngôn ngữ & API**: Python 3.10+, Flask (`>=3.0.0`), Flask-CORS
* **Xử lý dữ liệu & Học máy**: Pandas, NumPy, Scikit-learn (`TfidfVectorizer`, `cosine_similarity`), SciPy, Joblib
* **Kết nối CSDL**: PyMySQL (kết nối trực tiếp `phone_store_db`)

### 3. Frontend (`frontend/`)
* **Ngôn ngữ & Giao diện**: HTML5, CSS3 (Custom Variables, Responsive Layout), JavaScript (ES6+)
* **UI Framework & Thư viện**: Bootstrap 5.3.0, Font Awesome 6.4.0, Swiper.js 10
* **Kiến trúc Client**: Tách biệt tầng giao tiếp API (`js/services/http-client.js`, `auth.service.js`, `product.service.js`, `cart.service.js`, `order.service.js`, `personalization.service.js`,...), các Component dùng chung (`header.js`, `footer.js`, `product-cards.js`) và logic từng trang (`js/pages/`).

---

## 📁 Cấu trúc thư mục dự án

```text
DoAnChuyenNganh_2027/
├── ai_recommender/                         # PHÂN HỆ GỢI Ý AI (Python Flask + Scikit-learn)
│   ├── app.py                              # Flask API Server (Port 5001) cung cấp 4 chế độ gợi ý & metrics
│   ├── collaborative_model.py              # Mô hình User-Based Collaborative Filtering (Cosine Similarity)
│   ├── train_collaborative.py              # Script huấn luyện & đánh giá mô hình CF từ dữ liệu MySQL
│   ├── test_collaborative_model.py         # Kiểm thử mô hình Collaborative Filtering
│   ├── requirements.txt                    # Danh sách thư viện Python
│   └── models/                             # Mô hình đã huấn luyện (.pkl) & báo cáo đánh giá (.json / .md)
│
├── backend/                                # PHÂN HỆ BACKEND (Node.js + Express + MySQL)
│   ├── database/
│   │   ├── database.sql                    # File SQL khởi tạo schema cơ sở dữ liệu
│   │   ├── phone_store_db_backup_20261209.sql # Bản sao lưu dữ liệu đầy đủ
│   │   ├── migrations/                     # Các file SQL migration theo giai đoạn
│   │   └── seeders/
│   │       └── initial.seeder.js           # Dữ liệu mẫu (User, Admin, Sản phẩm, Phụ kiện, Cá nhân hóa)
│   ├── scripts/
│   │   ├── migrate.js                      # Script tự động tạo DB & nạp schema từ database.sql
│   │   └── seed.js                         # Script nạp dữ liệu mẫu vào MySQL
│   ├── src/
│   │   ├── config/                         # Cấu hình môi trường (app.config.js) & kết nối Sequelize (db.config.js)
│   │   ├── constants/                      # Hằng số mã trạng thái HTTP, vai trò, trạng thái đơn hàng
│   │   ├── controllers/                    # Tầng điều khiển (auth, product, accessory, cart, order, review, admin, personalization...)
│   │   ├── middlewares/                    # Xác thực JWT, phân quyền Admin, validate dữ liệu, upload ảnh, xử lý lỗi
│   │   ├── models/                         # 13 Sequelize Models (bao gồm cart_items) & định nghĩa quan hệ
│   │   ├── repositories/                   # Tầng truy vấn CSDL & thuật toán gợi ý cá nhân hóa
│   │   ├── routes/                         # Định tuyến API (/api/auth, /api/cart, /api/orders, /api/personalization...)
│   │   ├── services/                       # Tầng xử lý logic nghiệp vụ
│   │   ├── utils/                          # ApiResponse, ApiError, Logger, vietqr.util.js (EMVCo VietQR)
│   │   ├── validators/                     # Bộ quy tắc kiểm tra dữ liệu đầu vào
│   │   ├── app.js                          # Khởi tạo Express App & Middlewares
│   │   └── server.js                       # Entry point khởi chạy HTTP Server & kết nối MySQL
│   ├── tests/                              # Unit test & Integration test (Jest / Supertest)
│   ├── .env.example                        # File mẫu cấu hình biến môi trường (DB, JWT, Google OAuth, VietQR)
│   └── package.json
│
├── frontend/                               # PHÂN HỆ FRONTEND (Client & Admin UI)
│   ├── index.html                          # Trang chủ cửa hàng (Banner, Flash Sale, Gợi ý cá nhân hóa)
│   ├── pages/                              # Các trang dành cho Khách hàng
│   │   ├── sanpham.html                    # Danh sách sản phẩm, tìm kiếm & lọc đa tiêu chí
│   │   ├── chitiet.html                    # Chi tiết điện thoại, thông số kỹ thuật, đánh giá
│   │   ├── chitiet-phukien.html            # Chi tiết phụ kiện
│   │   ├── giohang.html                    # Giỏ hàng đồng bộ DB & áp mã giảm giá
│   │   ├── checkout.html                   # Đặt hàng, chọn phương thức thanh toán & hiển thị mã VietQR
│   │   ├── order-success.html              # Xác nhận đặt hàng & theo dõi trạng thái thanh toán QR real-time
│   │   ├── kiem-tra-hoa-don.html           # Tra cứu trạng thái đơn hàng / hóa đơn
│   │   ├── login.html                      # Đăng nhập & Đăng ký khách hàng (hỗ trợ Google OAuth)
│   │   ├── account.html                    # Quản lý hồ sơ, đơn hàng, sổ địa chỉ, yêu thích, lịch sử xem, thông báo
│   │   ├── danhgia.html                    # Trang tổng hợp đánh giá khách hàng
│   │   ├── lienhe.html                     # Liên hệ & hệ thống showroom
│   │   └── ...                             # Các trang chính sách bảo hành, đổi trả, bảo mật, hướng dẫn
│   ├── admin/                              # Khu vực dành riêng cho Quản trị viên
│   │   ├── index.html                      # Dashboard doanh thu, QL Sản phẩm, Đơn hàng/VietQR, AI Gợi ý, Đánh giá
│   │   ├── login.html                      # Đăng nhập Admin (tài khoản & Google OAuth Admin)
│   │   └── so-do-he-thong.html             # Bộ sơ đồ phân tích thiết kế hệ thống (Use Case, Activity, ERD)
│   ├── css/                                # Hệ thống Stylesheet phân chia theo base, layouts, components, pages
│   ├── js/                                 # Mã nguồn JavaScript (services, core, components, pages)
│   └── images/                             # Tài nguyên hình ảnh banner & sản phẩm
│
└── README.md                               # Tài liệu tổng quan dự án (File hiện tại)
```

---

## ✨ Tính năng chính

### 🛒 1. Phân hệ Khách hàng (E-Commerce Core & VietQR)
* **Tìm kiếm & Bộ lọc thông minh**: Lọc theo thương hiệu (Apple, Samsung, Xiaomi, OPPO...), khoảng giá, dung lượng RAM, bộ nhớ trong (ROM), sắp xếp theo giá / độ phổ biến.
* **Giỏ hàng đồng bộ Database (`cart_items`)**: Lưu giỏ hàng trực tiếp trên MySQL theo từng tài khoản (`user_id`), kiểm soát giới hạn tồn kho theo thời gian thực, hỗ trợ tùy chọn phiên bản (`options`) và áp mã giảm giá.
* **Thanh toán đa phương thức & VietQR động**:
  * Hỗ trợ COD, chuyển khoản ngân hàng (**VietQR**) và ví điện tử (**MoMo**).
  * Tự động tạo chuỗi **VietQR động chuẩn EMVCo / NAPAS** kèm mã ngân hàng (`VIETQR_BANK_BIN`), số tài khoản, số tiền chính xác và nội dung chuyển khoản chuẩn hóa theo mã đơn hàng (`vietqr.util.js`).
  * Hỗ trợ đối soát thanh toán tự động qua **Webhook (SePay / Casso / Custom)** kèm API kiểm tra trạng thái thanh toán real-time (`payment-status`) và chế độ xác nhận QR demo trong môi trường phát triển.
* **Tra cứu & Hủy đơn hàng**: Theo dõi tiến trình đơn hàng (`pending` ➔ `processing` ➔ `shipping` ➔ `completed` / `cancelled`) theo mã đơn hoặc lịch sử tài khoản, hỗ trợ khách hàng tự hủy đơn hợp lệ và hoàn lại tồn kho.
* **Đánh giá & Bình luận**: Gửi đánh giá sao (1–5 sao) và nhận xét thực tế cho từng sản phẩm.

### 🎯 2. Phân hệ Cá nhân hóa & Gợi ý sản phẩm AI Hybrid (`ai_recommender/`)
* **Khảo sát nhu cầu thông minh (Cold-Start Survey 6 câu hỏi)**: Thu thập mục đích sử dụng, hãng yêu thích, ngân sách, cấu hình RAM/ROM, kích thước màn hình và phụ kiện quan tâm để gợi ý ngay cho khách mới.
* **Hệ thống gợi ý Weighted Hybrid (Python Flask + Scikit-learn)**:
  * **Collaborative Filtering (35%)**: Lọc cộng tác theo người dùng (`UserBasedCosineCF`) dựa trên lịch sử đơn hàng hoàn thành (`orders.order_status = 'completed'`).
  * **Content-Based Filtering (45%)**: Vector hóa thương hiệu, phân khúc giá, RAM/ROM, thông số kỹ thuật và mô tả sản phẩm bằng **TF-IDF + Cosine Similarity**.
  * **Popularity-Based (20%)**: Kết hợp lượt xem (`view_count`), đánh giá (`rating`), cờ nổi bật (`hot`) và bán chạy (`best_selling`) — tự động làm fallback khi gặp bài toán Cold-Start.
* **Tiện ích tài khoản cá nhân**: Quản lý **Sổ địa chỉ nhận hàng** (`user_addresses`), **Danh sách yêu thích** (`user_wishlists`), **Lịch sử xem gần đây** (`user_browsing_history`), **Sở thích & Giao diện** (`user_preferences`) và **Hộp thư thông báo cá nhân** (`user_notifications`).

### 🛡️ 3. Phân hệ Quản trị viên (Admin Portal)
* **Thống kê tổng quan & Chuông thông báo Real-time (SSE)**: Theo dõi doanh thu, số lượng đơn hàng, sản phẩm, khách hàng và nhận thông báo đơn hàng mới / xác nhận QR theo thời gian thực qua Server-Sent Events (`/api/admin/notifications/stream`).
* **Quản lý danh mục**: Thêm mới, chỉnh sửa, ẩn/hiện điện thoại và phụ kiện, tải ảnh trực tiếp lên server.
* **Quản lý đơn hàng & Thanh toán VietQR**: Duyệt/cập nhật trạng thái đơn hàng, xác nhận thanh toán chuyển khoản VietQR thủ công hoặc xử lý hoàn tiền hủy đơn (`refund-cancel`).
* **Giám sát & Mô phỏng AI Gợi ý**: Xem tổng quan dữ liệu và mô phỏng kết quả 3 bộ lọc gợi ý (Popularity, Content-Based, Collaborative) ngay trên giao diện Admin.
* **Kiểm duyệt đánh giá & Cấu hình**: Duyệt/từ chối bình luận, quản lý khách hàng, cấu hình Google OAuth Admin và thông tin cửa hàng.

---

## 🗄️ Thiết kế Cơ sở dữ liệu (13 Bảng MySQL)

Cơ sở dữ liệu **`phone_store_db`** gồm **13 bảng** chuẩn hóa (InnoDB, `utf8mb4_unicode_ci`):

| STT | Tên bảng | Nhóm | Mô tả chức năng |
|:---:|---|---|---|
| 1 | `users` | Lõi TMĐT | Lưu thông tin tài khoản, mật khẩu băm bcrypt, phân quyền (`user`/`admin`) và trạng thái khảo sát |
| 2 | `products` | Lõi TMĐT | Thông tin điện thoại, giá bán, khuyến mãi, tồn kho, RAM/ROM, thông số JSON (`specs`), lượt xem |
| 3 | `accessories` | Lõi TMĐT | Thông tin phụ kiện (tai nghe, cáp sạc, ốp lưng, pin dự phòng...) |
| 4 | `cart_items` | Giỏ hàng DB | Lưu giỏ hàng đồng bộ theo tài khoản (`user_id`, `product_id`, `quantity`, `options` JSON) |
| 5 | `orders` | Lõi TMĐT | Thông tin đơn đặt hàng, người nhận, phương thức & trạng thái thanh toán (COD / VietQR / MoMo) và giao hàng |
| 6 | `order_items` | Lõi TMĐT | Chi tiết từng sản phẩm, đơn giá và số lượng trong đơn hàng |
| 7 | `reviews` | Lõi TMĐT | Đánh giá sao (1–5) và bình luận sản phẩm kèm trạng thái kiểm duyệt |
| 8 | `settings` | Lõi TMĐT | Lưu trữ cấu hình hệ thống dạng `key` – `value` |
| 9 | `user_addresses` | Cá nhân hóa | Sổ địa chỉ nhận hàng cá nhân (hỗ trợ nhiều địa chỉ & đặt mặc định) |
| 10 | `user_wishlists` | Cá nhân hóa | Danh sách sản phẩm yêu thích của từng người dùng |
| 11 | `user_browsing_history` | Cá nhân hóa | Lịch sử xem sản phẩm, số lần xem (`view_count`) và thời điểm xem gần nhất |
| 12 | `user_preferences` | Cá nhân hóa | Lưu hãng yêu thích, ngân sách, dữ liệu khảo sát 6 câu hỏi (`survey_data`), chế độ sáng/tối |
| 13 | `user_notifications` | Cá nhân hóa | Hộp thư thông báo cá nhân (đơn hàng, khuyến mãi, hệ thống) và trạng thái đã đọc |

---

## 🔌 Danh sách RESTful API Endpoints

### 1. Backend Node.js API (`http://localhost:5000/api`)

| Module | Endpoint chính | Mô tả |
|---|---|---|
| **Health Check** | `GET /api/health` | Kiểm tra trạng thái hoạt động của Server |
| **Auth** | `POST /api/auth/register`<br>`POST /api/auth/login`<br>`POST /api/auth/google-login`<br>`POST /api/auth/admin-login`<br>`POST /api/auth/admin-google-login`<br>`GET, PUT /api/auth/profile`<br>`PUT /api/auth/change-password` | Đăng ký, đăng nhập Khách hàng / Admin (thường & Google OAuth 2.0), xem/cập nhật hồ sơ, đổi mật khẩu |
| **Products** | `GET /api/products`<br>`GET /api/products/hot`<br>`GET /api/products/discount`<br>`GET /api/products/best-seller`<br>`GET /api/products/:id`<br>`POST, PUT, DELETE /api/products/:id` | Lấy danh sách, lọc sản phẩm nổi bật/giảm giá/bán chạy, xem chi tiết & CRUD (Admin) |
| **Accessories** | `GET /api/accessories`<br>`GET /api/accessories/:id`<br>`POST, PUT, DELETE /api/accessories/:id` | Danh sách, chi tiết phụ kiện & CRUD (Admin) |
| **Cart (`cart_items`)** | `GET /api/cart`<br>`POST /api/cart/add`<br>`PUT /api/cart/item/:id`<br>`DELETE /api/cart/item/:id`<br>`POST /api/cart/clear` | Đồng bộ giỏ hàng DB: xem, thêm, cập nhật số lượng, xóa từng sản phẩm hoặc xóa toàn bộ giỏ |
| **Orders & VietQR** | `POST /api/orders`<br>`GET /api/orders/track`<br>`GET /api/orders/my-orders`<br>`GET /api/orders/:id`<br>`GET /api/orders/:id/payment-status`<br>`POST /api/orders/:id/confirm-payment`<br>`PATCH /api/orders/:id/cancel`<br>`POST /api/orders/webhook/payment`<br>`POST /api/orders/webhook/sepay`<br>`POST /api/orders/webhook/casso` | Tạo đơn hàng (kèm sinh mã VietQR động), tra cứu đơn, kiểm tra trạng thái thanh toán real-time, xác nhận QR, hủy đơn, nhận Webhook đối soát từ SePay / Casso |
| **Personalization** | `GET /api/personalization/recommendations`<br>`GET /api/personalization/recommendations/popular`<br>`GET /api/personalization/recommendations/tags`<br>`POST /api/personalization/recommendations/survey`<br>`GET, POST, PUT, DELETE /api/personalization/addresses`<br>`GET, POST /api/personalization/wishlist/...`<br>`GET, POST, DELETE /api/personalization/history`<br>`GET, PUT /api/personalization/preferences`<br>`GET, PATCH /api/personalization/notifications` | Hệ thống gợi ý sản phẩm, khảo sát 6 câu hỏi, quản lý sổ địa chỉ, yêu thích, lịch sử xem, sở thích và thông báo *(hỗ trợ đồng thời qua alias `/api/user/...`)* |
| **Reviews** | `GET /api/reviews/product/:productId`<br>`POST /api/reviews`<br>`PATCH /api/reviews/:id/status` | Xem đánh giá theo sản phẩm, gửi đánh giá mới, duyệt đánh giá (Admin) |
| **Admin** | `GET /api/admin/stats`<br>`GET /api/admin/revenue`<br>`GET /api/admin/notifications/stream`<br>`GET, POST, PUT, DELETE /api/admin/customers`<br>`GET, PUT /api/admin/orders`<br>`PATCH /api/admin/orders/:id/status`<br>`PATCH /api/admin/orders/:id/confirm-payment`<br>`PATCH /api/admin/orders/:id/refund-cancel`<br>`GET /api/admin/recommendations/overview`<br>`GET /api/admin/recommendations/simulate`<br>`PUT /api/admin/settings` | Thống kê doanh thu, chuông thông báo SSE, quản lý khách hàng/đơn hàng, xác nhận thanh toán VietQR, hoàn tiền hủy đơn, giám sát & mô phỏng AI gợi ý, lưu cấu hình |

### 2. AI Recommender Python API (`http://localhost:5001/api`)

| Endpoint | Tham số / Mô tả |
|---|---|
| `GET /api/recommend` | Query: `userId`, `type` (`hybrid` \| `collaborative` \| `content` \| `popularity`), `limit` — Trả về danh sách gợi ý kèm điểm số chi tiết từng thuật toán |
| `GET /api/model/metrics` | Trả về báo cáo huấn luyện & đánh giá mô hình Collaborative Filtering (`models/evaluation_report.json`) |
| `GET /api/model/similarity` | Trả về ma trận tương đồng Cosine giữa các người dùng từ mô hình đã huấn luyện (`models/cf_cosine_model.pkl`) |

---

## 🚀 Hướng dẫn cài đặt & Khởi chạy

### Yêu cầu môi trường
* **Node.js** >= 18.x
* **Python** >= 3.10 *(cho dịch vụ `ai_recommender/`)*
* **MySQL Server** >= 8.0 (hoặc XAMPP / Laragon / MySQL Workbench đang mở cổng `3306`)
* Trình duyệt web & tiện ích **Live Server** trên VS Code (chạy cổng `5500`)

### Bước 1: Cấu hình & Khởi chạy Backend (`backend/`)

1. Di chuyển vào thư mục `backend` và cài đặt các gói thư viện:
   ```bash
   cd backend
   npm install
   ```

2. Tạo file `.env` từ `.env.example` và điền thông tin MySQL, Google OAuth (nếu dùng) và cấu hình tài khoản nhận **VietQR**:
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

   CLIENT_URL=http://localhost:5500,http://127.0.0.1:5500,http://localhost:5000,http://127.0.0.1:5000
   PUBLIC_WEBSITE_URL=http://localhost:5000

   # Google OAuth 2.0 (Đăng nhập Khách hàng & Admin bằng Google cá nhân)
   GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
   ADMIN_GOOGLE_EMAILS=your-admin-email@gmail.com

   # VietQR & Payment Webhook (SePay / Casso / Custom)
   VIETQR_BANK_BIN=971025
   VIETQR_ACCOUNT_NO=0961157102
   VIETQR_ACCOUNT_NAME=PHAN TRAN TRUONG HUY
   PAYMENT_WEBHOOK_SECRET=your-payment-webhook-secret-key
   ALLOW_DEMO_QR_CONFIRM=true
   ```

3. Khởi tạo Cơ sở dữ liệu (tự động tạo DB `phone_store_db` và nạp schema; bảng `cart_items` được Sequelize tự động đồng bộ khi chạy server):
   ```bash
   npm run db:migrate
   ```

4. Nạp dữ liệu mẫu ban đầu (hoặc import trực tiếp bản sao lưu `backend/database/phone_store_db_backup_20261209.sql` vào MySQL):
   ```bash
   npm run db:seed
   ```

5. Khởi chạy Server Backend ở chế độ Development:
   ```bash
   npm run dev
   ```
   > Server sẽ chạy tại: `http://localhost:5000` (Kiểm tra nhanh tại: `http://localhost:5000/api/health`)

### Bước 2: Khởi chạy Dịch vụ AI Gợi ý (`ai_recommender/`)

1. Mở một terminal mới, di chuyển vào thư mục `ai_recommender` và cài đặt thư viện Python:
   ```bash
   cd ai_recommender
   pip install -r requirements.txt
   ```

2. *(Tùy chọn)* Huấn luyện lại mô hình Collaborative Filtering từ dữ liệu MySQL mới nhất:
   ```bash
   python train_collaborative.py
   ```

3. Khởi chạy Flask API Server:
   ```bash
   python app.py
   ```
   > Dịch vụ AI sẽ chạy tại: `http://localhost:5001` (Kiểm tra nhanh tại: `http://localhost:5001/api/recommend?userId=6&type=hybrid`)

### Bước 3: Khởi chạy Frontend (`frontend/`)

1. Mở thư mục dự án trên **VS Code**.
2. Nhấp chuột phải vào file `frontend/index.html` ➔ Chọn **"Open with Live Server"** (mặc định chạy ở địa chỉ `http://127.0.0.1:5500/frontend/index.html` hoặc `http://localhost:5500`).
3. Trang quản trị Admin truy cập tại: `frontend/admin/login.html`.

---

## 🔑 Phương thức đăng nhập & Tài khoản dùng thử

### 1. Đăng nhập bằng Google (OAuth 2.0) — Khuyến nghị
* **Quản trị viên (Admin)** (`frontend/admin/login.html`): Đăng nhập trực tiếp bằng **tài khoản Google cá nhân được ủy quyền** (khai báo trong biến `ADMIN_GOOGLE_EMAILS` ở `backend/.env`; các email ngoài danh sách sẽ bị từ chối quyền quản trị).
* **Khách hàng (User)** (`frontend/pages/login.html`): Có thể **đăng ký tài khoản mới** (Email/SĐT + mật khẩu) hoặc bấm **Đăng nhập bằng Google** với bất kỳ tài khoản Google nào (hệ thống tự động tạo tài khoản khách hàng mới ở lần đăng nhập đầu tiên).

### 2. Tài khoản mẫu dùng thử (Seed Data)
Sau khi chạy lệnh `npm run db:seed`, có thể dùng thêm các tài khoản mặc định cục bộ sau:

| Vai trò | Email đăng nhập | Số điện thoại | Mật khẩu | Trang đăng nhập |
|---|---|---|---|---|
| **Quản trị viên (Admin)** | `admin@thegioididong.com` *(hoặc Google cá nhân trong `ADMIN_GOOGLE_EMAILS`)* | `0900000000` | `admin123` | `frontend/admin/login.html` |
| **Khách hàng (User)** | `khachhang@gmail.com` *(hoặc đăng ký / đăng nhập bằng Google)* | `0987654321` | `user123` | `frontend/pages/login.html` |
