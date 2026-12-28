# TH Tech: website bán điện thoại và phụ kiện có gợi ý cá nhân hóa

Đồ án chuyên ngành "Xây dựng hệ thống bán hàng kết hợp gợi ý sản phẩm theo hướng cá nhân hóa người dùng".

Khách xem máy, đặt hàng và trả tiền khi nhận hàng hoặc quét mã VietQR. Trang chủ xếp máy theo từng khách, dựa trên khảo sát 5 câu, lịch sử xem, yêu thích, đánh giá và đơn đã mua. Quản trị viên quản lý kho, đơn hàng, khách hàng và kiểm tra được vì sao một máy được gợi ý.

Hệ thống dùng Node.js, Express, Sequelize và MySQL ở máy chủ, HTML/CSS/JavaScript ở giao diện, và Python để huấn luyện, đánh giá bộ lọc cộng tác.

## Mục lục

1. [Chạy thử](#chạy-thử)
2. [Tài khoản mẫu](#tài-khoản-mẫu)
3. [Chức năng](#chức-năng)
4. [Kiến trúc](#kiến-trúc)
5. [Cách tính gợi ý](#cách-tính-gợi-ý)
6. [Cơ sở dữ liệu](#cơ-sở-dữ-liệu)
7. [API](#api)
8. [Sơ đồ](#sơ-đồ)
9. [Kiểm thử](#kiểm-thử)
10. [Giới hạn hiện tại](#giới-hạn-hiện-tại)
11. [Cấu trúc thư mục](#cấu-trúc-thư-mục)

## Chạy thử

Cần Node.js từ bản 18 và MySQL từ bản 8.0 (hoặc XAMPP, Laragon) đang mở cổng 3306. Python từ bản 3.10 chỉ cần khi muốn chạy phần đánh giá mô hình.

### 1. Cấu hình

```bash
cd backend
npm install
cp .env.example .env
```

Trên Command Prompt, thay `cp` bằng `copy`. Mở `.env` và sửa các biến sau:

| Biến | Ý nghĩa |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Kết nối MySQL |
| `JWT_SECRET`, `ADMIN_JWT_SECRET` | Hai khóa ký token riêng cho khách và quản trị viên |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Đăng nhập Google, bỏ qua nếu không dùng |
| `ADMIN_GOOGLE_EMAILS` | Các Gmail được vào trang quản trị, cách nhau bằng dấu phẩy |
| `VIETQR_BANK_BIN`, `VIETQR_ACCOUNT_NO`, `VIETQR_ACCOUNT_NAME`, `VIETQR_MOMO_REF` | Tài khoản nhận tiền. Dùng tài khoản ngân hàng thì để trống `VIETQR_MOMO_REF` |
| `PAYMENT_WEBHOOK_SECRET` | Khóa kiểm tra webhook từ SePay hoặc Casso |
| `ALLOW_DEMO_QR_CONFIRM` | `true` để xác nhận thanh toán giả lập khi chạy thử, `false` khi nhận tiền thật |

### 2. Tạo cơ sở dữ liệu

> **Cảnh báo:** `npm run db:migrate` xóa và tạo lại 12 bảng trong `DB_NAME`, dữ liệu đang có sẽ mất. Chỉ chạy khi cài lần đầu hoặc muốn làm lại từ đầu.

```bash
npm run db:migrate
npm run db:seed
```

Bảng thứ 13, `cart_items`, được Sequelize tạo khi chạy `db:seed` hoặc khi khởi động máy chủ.

Muốn dùng bộ dữ liệu ngày 09/12/2026 thay cho dữ liệu mẫu thì nhập tệp `backend/database/phone_store_db_backup_20261209.sql` vào MySQL, không cần chạy hai lệnh trên.

### 3. Khởi động

```bash
npm run dev
```

| Địa chỉ | Nội dung |
|---|---|
| `http://localhost:5000` | Trang khách hàng |
| `http://localhost:5000/admin/login.html` | Trang quản trị |
| `http://localhost:5000/api/health` | Kiểm tra máy chủ |

Máy chủ phục vụ luôn thư mục `frontend/`. Khi sửa giao diện có thể dùng Live Server ở cổng 5500, cổng này đã có trong `CLIENT_URL` của tệp mẫu.

### 4. Dịch vụ Python (không bắt buộc)

Website không gọi dịch vụ này nên vẫn chạy đủ chức năng khi không bật nó.

```bash
cd ai_recommender
pip install -r requirements.txt
python train_collaborative.py
python app.py
```

`train_collaborative.py` huấn luyện lại mô hình và ghi đè kết quả trong `ai_recommender/models/`. `app.py` mở API ở `http://localhost:5001`. Hai tệp này không đọc `backend/.env`: `app.py` dùng cố định tài khoản `root` không mật khẩu, nên nếu MySQL của bạn khác thì sửa `DB_CONFIG` ở đầu tệp; `train_collaborative.py` nhận các biến môi trường `DB_*`.

## Tài khoản mẫu

`npm run db:seed` tạo hai tài khoản:

| Vai trò | Email | Số điện thoại | Mật khẩu |
|---|---|---|---|
| Quản trị viên | `admin@thegioididong.com` | `0900000000` | `admin123` |
| Khách hàng | `khachhang@gmail.com` | `0987654321` | `user123` |

Hai mật khẩu này công khai, chỉ dùng trên máy phát triển. Khách cũng có thể tự đăng ký hoặc đăng nhập bằng Google. Lần đăng nhập Google đầu tiên tạo tài khoản mới. Trang quản trị chỉ nhận Gmail có trong `ADMIN_GOOGLE_EMAILS`.

## Chức năng

### Khách hàng

- Tìm máy và lọc theo giá, hãng, RAM, bộ nhớ, màn hình, pin.
- Trả lời khảo sát 5 câu: hãng, ngân sách, nhu cầu, RAM và bộ nhớ, màn hình. Dừng giữa chừng thì lần sau làm tiếp.
- Xem gợi ý kết hợp hoặc xem riêng từng bộ lọc, có kèm lý do.
- Giỏ hàng lưu theo tài khoản và giới hạn theo tồn kho.
- Đặt hàng, trả tiền khi nhận hàng, chuyển khoản VietQR hoặc MoMo quét mã.
- Theo dõi đơn, tra cứu hóa đơn, tự hủy đơn khi còn chờ xác nhận và chưa trả tiền.
- Đánh giá sản phẩm, quản lý hồ sơ, sổ địa chỉ, yêu thích, lịch sử xem và thông báo.

### Quản trị viên

- Bảng điều khiển có doanh thu, đơn theo trạng thái, cơ cấu theo danh mục và thương hiệu.
- Trang Thống kê sản phẩm xếp hạng máy bán chạy, máy được bấm xem nhiều và máy được xem lâu nhất.
- Thêm, sửa, ẩn, xóa điện thoại và phụ kiện; tải ảnh; bật khuyến mãi 10 %; quản lý tồn kho.
- Duyệt đơn, xác nhận tiền QR, hủy đơn kèm hoàn tiền. Hoàn tiền phải chuyển khoản bằng tay rồi nhập mã giao dịch.
- Nhận thông báo đơn mới và tiền về qua Server-Sent Events.
- Xem kết quả ba bộ lọc, độ tương đồng giữa các khách và chạy thử gợi ý cho một khách.
- Quản lý khách hàng, duyệt đánh giá, sửa cấu hình cửa hàng.

### Thanh toán VietQR

Mỗi đơn có mã gồm `THT` và 10 chữ số. Máy chủ sinh mã QR chứa sẵn số tiền và mã đơn. SePay hoặc Casso gọi webhook khi có tiền vào, máy chủ kiểm tra khóa, tìm đơn theo nội dung chuyển khoản rồi so số tiền:

- Đủ tiền: đơn chuyển sang đã thanh toán và đang xử lý.
- Thiếu tiền: đơn giữ nguyên, quản trị viên nhận cảnh báo.
- Quá 15 phút chưa trả: đơn bị hủy và trả lại tồn kho ở lần có người đọc đơn kế tiếp. Máy chủ không có tác vụ chạy nền cho việc này.

## Kiến trúc

```text
Trình duyệt (frontend/)
   │  fetch + JWT, SSE cho trang quản trị
   ▼
Node.js + Express, cổng 5000 (backend/)   ◄── webhook SePay / Casso
   Route → Controller → Service → Repository
   │  Sequelize
   ▼
MySQL: phone_store_db (13 bảng)
   ▲
   │  PyMySQL, chỉ đọc
Python + Flask, cổng 5001 (ai_recommender/)
   Huấn luyện và đánh giá lọc cộng tác, chạy độc lập với website
```

| Phần | Công nghệ |
|---|---|
| Máy chủ | Node.js, Express 4, Sequelize 6, mysql2, jsonwebtoken, bcryptjs, helmet, express-validator, multer, qrcode |
| Giao diện | HTML, CSS, JavaScript, Bootstrap 5.3, Font Awesome 6.4, Swiper 10, Chart.js |
| Đánh giá mô hình | Python, Flask, pandas, NumPy, scikit-learn, joblib, PyMySQL |
| Kiểm thử | Jest, unittest |

## Cách tính gợi ý

Gợi ý trên website do `backend/src/services/personalization.service.js` tính, gồm ba bộ lọc:

- **Cộng tác:** tìm khách mua giống nhau bằng độ tương đồng cosine trên các đơn đã hoàn thành. Giữ láng giềng có độ tương đồng từ 0,15, tối đa 20 người.
- **Nội dung:** chấm điểm theo luật, so hãng, giá, cấu hình của máy với khảo sát và lịch sử của khách.
- **Phổ biến:** tính từ lượt xem, tìm kiếm, yêu thích, thêm giỏ, mua và đánh giá của mọi khách.

Điểm từng bộ lọc được đưa về đoạn từ 0 đến 1 rồi cộng theo trọng số:

| Dữ liệu của khách | Cộng tác | Nội dung | Phổ biến |
|---|:---:|:---:|:---:|
| Có người mua giống mình | 35 % | 45 % | 20 % |
| Có khảo sát hoặc tương tác | 0 | 70 % | 30 % |
| Chưa đăng nhập hoặc chưa có dữ liệu | 0 | 0 | 100 % |

Các trọng số và ngưỡng được đặt bằng tay, chưa dò bằng thực nghiệm.

Bản Python khác bản trên website: bộ lọc nội dung dùng TF-IDF, công thức phổ biến đơn giản hơn, và bước huấn luyện lấy mọi đơn chưa hủy với ngưỡng tương đồng lớn hơn 0.

### Kết quả đánh giá

Lần đánh giá ngày 22/11/2026 dùng cách giấu từng sản phẩm đã mua (leave-one-out), 15 lượt thử, trên bản Python:

| Phương pháp | HR@3 | HR@8 | MRR |
|---|:---:|:---:|:---:|
| Lọc cộng tác | 33,33 % | 66,67 % | 0,2594 |
| Xếp theo độ phổ biến | 46,67 % | 46,67 % | 0,3417 |

Dữ liệu chỉ có 5 khách và 16 cặp khách hàng – sản phẩm, nên kết quả này chưa suy rộng được cho cửa hàng thật. Bộ lọc nội dung và bước kết hợp chưa được đánh giá. Số liệu đầy đủ nằm ở [`EVALUATION_REPORT.md`](./ai_recommender/models/EVALUATION_REPORT.md).

## Cơ sở dữ liệu

![Sơ đồ quan hệ giữa các bảng](./docs/diagrams/03-erd-co-so-du-lieu.svg)

| Bảng | Nội dung |
|---|---|
| `users` | Tài khoản khách và quản trị viên |
| `products` | Điện thoại, giá, thông số, tồn kho |
| `accessories` | Phụ kiện, máy tương thích, tồn kho |
| `orders` | Đơn hàng, người nhận, thanh toán, trạng thái |
| `order_items` | Sản phẩm trong đơn, giữ tên và giá lúc mua |
| `cart_items` | Giỏ hàng theo tài khoản |
| `reviews` | Đánh giá và trạng thái duyệt |
| `settings` | Cấu hình cửa hàng dạng khóa – giá trị |
| `user_preferences` | Câu trả lời khảo sát, ngân sách, giao diện sáng hoặc tối |
| `user_browsing_history` | Số lần xem và tổng thời gian xem từng máy |
| `user_wishlists` | Sản phẩm yêu thích |
| `user_addresses` | Sổ địa chỉ |
| `user_notifications` | Thông báo cho khách |

## API

Máy chủ Node.js có 93 điểm cuối dưới `http://localhost:5000/api`. Khai báo đầy đủ nằm trong `backend/src/routes/`.

| Nhóm | Số lượng | Điểm cuối chính |
|---|:---:|---|
| `/auth` | 13 | `POST /register`, `/login`, `/google-login`, `/admin-login`, `/admin-google-login`; `GET, PUT /profile`; `PUT /change-password` |
| `/products` | 8 | `GET /`, `/hot`, `/discount`, `/best-seller`, `/:id`; `POST /`; `PUT, DELETE /:id` |
| `/accessories` | 5 | `GET /`, `/:id`; `POST /`; `PUT, DELETE /:id` |
| `/cart` | 5 | `GET /`; `POST /add`, `/clear`; `PUT, DELETE /item/:id` |
| `/orders` | 10 | `POST /`; `GET /track`, `/my-orders`, `/:id`, `/:id/payment-status`; `POST /:id/confirm-payment`; `PATCH /:id/cancel`; `POST /webhook/payment`, `/webhook/sepay`, `/webhook/casso` |
| `/reviews` | 6 | `GET /`, `/product/:productId`, `/purchased-products`; `POST /`; `PATCH /:id/status`; `DELETE /:id` |
| `/personalization` | 22 | `/recommendations`, `/recommendations/popular`, `/recommendations/tags`, `/recommendations/survey`, `/onboarding-status`, `/cart-signal/:productId`, `/preferences`, `/history`, `/wishlist`, `/addresses`, `/notifications` |
| `/admin` | 19 | `/stats`, `/revenue`, `/top-products`, `/notifications`, `/notifications/stream`, `/customers`, `/orders`, `/orders/:id/confirm-payment`, `/orders/:id/refund-cancel`, `/recommendations/overview`, `/recommendations/simulate`, `/settings` |
| Khác | 5 | `GET, PUT /settings`; `POST /upload/single`; `POST /contact`; `GET /health` |

Nhóm `/personalization` cũng dùng được qua `/user`. Bảng trên đếm mỗi điểm cuối một lần.

API của dịch vụ Python (`http://localhost:5001/api`):

| Điểm cuối | Nội dung |
|---|---|
| `GET /recommend?userId=&type=&limit=` | Gợi ý theo `hybrid`, `collaborative`, `content` hoặc `popularity` |
| `GET /model/metrics` | Kết quả đánh giá gần nhất |
| `GET /model/similarity` | Độ tương đồng giữa các khách |

## Sơ đồ

<details>
<summary>Ca sử dụng</summary>

Khách vãng lai và khách đã đăng nhập:

![Ca sử dụng của khách](./docs/diagrams/01-usecase-khach-hang.svg)

Quản trị viên:

![Ca sử dụng của quản trị viên](./docs/diagrams/02-usecase-quan-tri.svg)

</details>

<details>
<summary>Đặt hàng và thanh toán</summary>

![Sơ đồ hoạt động đặt hàng và thanh toán](./docs/diagrams/04-activity-dat-hang-thanh-toan.svg)

![Sơ đồ tuần tự đặt hàng](./docs/diagrams/06-sequence-dat-hang.svg)

![Sơ đồ tuần tự thanh toán VietQR qua SePay hoặc Casso](./docs/diagrams/07-sequence-vietqr-webhook.svg)

</details>

<details>
<summary>Gợi ý sản phẩm</summary>

![Sơ đồ hoạt động gợi ý sản phẩm](./docs/diagrams/05-activity-ai-recommender.svg)

</details>

## Kiểm thử

```bash
cd backend
npm test

cd ../ai_recommender
python -m unittest test_collaborative_model.py
```

Hiện có 54 ca cho Node.js và 4 ca cho Python. Các ca Node.js thay lớp truy cập dữ liệu bằng dữ liệu giả nên chạy được khi không có MySQL, và vì vậy chưa kiểm câu lệnh SQL hay khóa dòng trên cơ sở dữ liệu thật. Chưa có kiểm thử tự động cho giao diện.

## Giới hạn hiện tại

Hệ thống mới chạy trên máy phát triển. Cần xử lý các điểm sau trước khi mở cho khách thật:

- Đăng nhập Google chưa bắt buộc xác minh token ở mọi nhánh, và hai điểm cuối đọc, lưu cấu hình Google của quản trị viên chưa yêu cầu đăng nhập.
- Máy chủ tính tiền từ đơn giá và mức giảm do trình duyệt gửi lên, chưa đối chiếu với giá trong cơ sở dữ liệu.
- Mã giảm giá được kiểm tra ở trình duyệt.
- Xem chi tiết và tra cứu đơn không cần đăng nhập.
- Dịch vụ Python chạy bằng máy chủ phát triển của Flask với `debug=True`.

## Cấu trúc thư mục

```text
├── backend/
│   ├── database/          Lược đồ, bản sao lưu, migration, dữ liệu mẫu
│   ├── scripts/           migrate.js, seed.js
│   ├── src/
│   │   ├── routes/        Khai báo địa chỉ API
│   │   ├── middlewares/   Xác thực, phân quyền, kiểm tra dữ liệu, tải ảnh
│   │   ├── controllers/   Nhận yêu cầu, trả kết quả
│   │   ├── services/      Quy tắc nghiệp vụ, tính gợi ý
│   │   ├── repositories/  Truy vấn cơ sở dữ liệu
│   │   ├── models/        13 model Sequelize
│   │   ├── validators/    Luật kiểm tra dữ liệu đầu vào
│   │   └── utils/         VietQR, JWT, mật khẩu, định dạng phản hồi
│   └── tests/unit/        Kiểm thử Jest
├── frontend/
│   ├── index.html         Trang chủ
│   ├── pages/             Các trang của khách
│   ├── admin/             Trang quản trị, sơ đồ hệ thống
│   ├── css/, js/, images/
├── ai_recommender/        Huấn luyện, đánh giá và API Python
└── docs/diagrams/         7 sơ đồ SVG
```
