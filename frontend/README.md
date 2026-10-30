# 📱 Website Bán Điện Thoại - Thế Giới Di Động

## 🌐 Mô tả dự án

Dự án website bán điện thoại với giao diện hiện đại, thân thiện và tương thích đa thiết bị. Website được xây dựng bằng HTML5, CSS3, JavaScript và Bootstrap 5.

## ✨ Tính năng chính

### 📄 Các trang nội dung

1. **Trang chủ (index.html)**
   - Banner slider giới thiệu khuyến mãi
   - Thương hiệu nổi bật
   - Sản phẩm HOT
   - Giới thiệu cửa hàng
   - Tính năng nổi bật

2. **Trang danh sách sản phẩm (sanpham.html)**
   - Hiển thị tất cả sản phẩm
   - Bộ lọc sản phẩm:
     - Theo giá
     - Theo thương hiệu
     - Theo RAM
     - Theo bộ nhớ trong
   - Tìm kiếm sản phẩm
   - Sắp xếp sản phẩm
   - Phân trang

3. **Trang chi tiết sản phẩm (chitiet.html)**
   - Hình ảnh sản phẩm lớn + thumbnails
   - Thông tin chi tiết
   - Thông số kỹ thuật
   - Mô tả sản phẩm
   - Đánh giá khách hàng
   - Sản phẩm liên quan
   - Thêm vào giỏ hàng

4. **Trang giỏ hàng (giohang.html)**
   - Danh sách sản phẩm đã chọn
   - Cập nhật số lượng
   - Xóa sản phẩm
   - Tính tổng tiền
   - Áp dụng mã giảm giá
   - Thanh toán

5. **Trang đánh giá (danhgia.html)**
   - Danh sách đánh giá từ khách hàng
   - Form gửi đánh giá
   - Hệ thống xếp hạng sao
   - Thống kê đánh giá
   - Lọc đánh giá theo số sao

6. **Trang liên hệ (lienhe.html)**
   - Thông tin liên hệ
   - Form gửi tin nhắn
   - Bản đồ Google Maps
   - Hệ thống cửa hàng
   - Câu hỏi thường gặp

## 🛠️ Công nghệ sử dụng

- **HTML5** - Cấu trúc trang web
- **CSS3** - Styling và animations
- **Bootstrap 5.3.0** - Framework responsive
- **JavaScript (ES6+)** - Xử lý tương tác
- **Font Awesome 6.4.0** - Icons
- **Swiper.js** - Slider banner

## 📁 Cấu trúc thư mục chuẩn hóa (Frontend Architecture)

```
frontend/
├── index.html                  # Trang chủ Khách hàng (Entry Point chính tại root)
│
├── pages/                      # KHU VỰC KHÁCH HÀNG (Client / Customer Area)
│   ├── sanpham.html           # Danh sách sản phẩm & bộ lọc nâng cao
│   ├── chitiet.html           # Chi tiết sản phẩm điện thoại
│   ├── chitiet-phukien.html   # Chi tiết phụ kiện
│   ├── giohang.html           # Giỏ hàng & áp mã giảm giá
│   ├── checkout.html          # Thanh toán & đặt hàng
│   ├── order-success.html     # Xác nhận đặt hàng thành công
│   ├── kiem-tra-hoa-don.html  # Tra cứu đơn hàng / hóa đơn
│   ├── danhgia.html           # Đánh giá & phản hồi từ khách hàng
│   ├── lienhe.html            # Liên hệ, showroom, bản đồ
│   ├── login.html             # Đăng nhập & Đăng ký người dùng
│   ├── account.html           # Quản lý tài khoản & lịch sử đơn
│   ├── gioi-thieu.html        # Giới thiệu công ty
│   ├── huong-dan-mua-hang.html# Hướng dẫn mua hàng
│   ├── bao-hanh-sua-chua.html # Chính sách bảo hành
│   ├── chinh-sach-doi-tra.html# Chính sách đổi trả
│   ├── chinh-sach-bao-mat.html# Chính sách bảo mật
│   └── quy-che-hoat-dong.html # Quy chế hoạt động
│
├── admin/                      # KHU VỰC QUẢN TRỊ VIÊN (Admin Area - Tách riêng biệt)
│   ├── index.html              # Bảng điều khiển quản trị (Dashboard, Chart & CRUD)
│   ├── login.html              # Đăng nhập quản trị viên
│   ├── export-import.html      # Sao lưu & khôi phục dữ liệu
│   ├── reset-data.html         # Reset dữ liệu mẫu mặc định
│   └── so-do-he-thong.html     # Sơ đồ kiến trúc & use cases
│
├── css/
│   ├── base/
│   │   └── variables.css      # Biến màu sắc, font, typography
│   ├── layouts/
│   │   ├── header.css         # Style thanh header, logo, navbar
│   │   └── footer.css         # Style chân trang, copyright
│   ├── components/
│   │   ├── cards.css          # Style thẻ sản phẩm, thẻ phụ kiện
│   │   └── buttons.css        # Style nút bấm, floating back-to-top
│   ├── pages/                 # Stylesheet riêng biệt cho từng trang
│   │   ├── admin.css          # CSS Bảng điều khiển quản trị (16KB)
│   │   ├── login.css          # CSS Trang đăng nhập / đăng ký
│   │   ├── sanpham.css        # CSS Bộ lọc sản phẩm
│   │   ├── chitiet.css        # CSS Chi tiết sản phẩm
│   │   ├── home.css           # CSS Flash sale banner & countdown
│   │   ├── danhgia.css        # CSS Đánh giá khách hàng
│   │   ├── lienhe.css         # CSS Liên hệ & showroom
│   │   ├── giohang.css        # CSS Giỏ hàng
│   │   ├── admin-login.css    # CSS Đăng nhập admin
│   │   ├── reset-data.css     # CSS Trang reset
│   │   ├── export-import.css  # CSS Trang export/import
│   │   └── so-do-he-thong.css # CSS Sơ đồ hệ thống (23KB)
│   └── style.css              # Stylesheet dùng chung toàn hệ thống
│
├── js/
│   ├── services/              # TẦNG DỊCH VỤ KẾT NỐI BACKEND NODE.JS (REST API)
│   │   ├── config.js          # Cấu hình BASE_URL, USE_MOCK, ENDPOINTS, TIMEOUT
│   │   ├── http-client.js     # Wrapper fetch() chuẩn RESTful (GET, POST, PUT, PATCH, DELETE, JWT Header)
│   │   ├── mock-backend.js    # Giả lập Server Node.js (Mock Controller, Database, Network Delay)
│   │   ├── auth.service.js    # Xác thực khách hàng & admin, token JWT (AuthService)
│   │   ├── product.service.js # Dịch vụ sản phẩm, phụ kiện, bộ lọc (ProductService)
│   │   ├── cart.service.js    # Dịch vụ giỏ hàng (CartService)
│   │   ├── order.service.js   # Dịch vụ đơn hàng & tra cứu hóa đơn (OrderService)
│   │   ├── customer.service.js# Dịch vụ quản lý khách hàng (CustomerService)
│   │   ├── review.service.js  # Dịch vụ đánh giá & duyệt đánh giá (ReviewService)
│   │   ├── setting.service.js # Dịch vụ cấu hình website (SettingService)
│   │   └── api-bundle.js      # Gói nạp tổng hợp toàn bộ Service cho mọi trang HTML
│   │
│   ├── core/
│   │   ├── utils.js           # Các hàm tiện ích (formatPrice, showNotification)
│   │   └── cart-manager.js    # Logic giỏ hàng dùng chung chuẩn hóa qua CartService
│   ├── components/
│   │   ├── header.js          # Component Header & Navbar (tái sử dụng toàn trang)
│   │   ├── footer.js          # Component Footer & Back-to-top (tái sử dụng toàn trang)
│   │   ├── logo.js            # Component Logo Thế Giới Di Động & auto-init
│   │   └── product-cards.js   # Component render thẻ sản phẩm & phụ kiện
│   ├── pages/                 # Logic JavaScript riêng biệt cho từng trang (Async/Await)
│   │   ├── home.js            # Slider Swiper, đồng hồ đếm ngược
│   │   ├── products.js        # Lọc, tìm kiếm, phân trang sản phẩm qua ProductService
│   │   ├── product-detail.js  # Xem chi tiết & đánh giá qua ProductService, ReviewService
│   │   ├── accessory-detail.js# Xem & mua phụ kiện qua ProductService, CartService
│   │   ├── cart.js            # Tính tiền, áp mã voucher qua CartService
│   │   ├── checkout.js        # Xử lý đặt hàng qua OrderService & CartService
│   │   ├── order-success.js   # Hiển thị thông tin đơn qua OrderService
│   │   ├── invoice-check.js   # Tra cứu hóa đơn theo SĐT / mã đơn qua OrderService
│   │   ├── reviews.js         # Lọc sao, gửi đánh giá qua ReviewService
│   │   ├── contact.js         # Form liên hệ qua SettingService
│   │   ├── login.js           # Chuyển tab đăng nhập/đăng ký
│   │   ├── account.js         # Quản lý tài khoản & lịch sử đơn qua AuthService, OrderService
│   │   ├── admin.js           # Bảng quản trị kết nối AdminService, ProductService, OrderService...
│   │   ├── admin-login.js     # Xác thực tài khoản quản trị qua AuthService.adminLogin
│   │   ├── reset-data.js      # Xóa cache phiên làm việc
│   │   └── export-import.js   # Thống kê hệ thống
│   ├── auth.js                # Quản lý phiên người dùng chuẩn hóa qua AuthService
│   ├── settings-loader.js     # Nạp cài đặt giao diện qua SettingService
│   └── main.js                # Khởi tạo giao diện, bộ đếm flash sale & gọi ProductService
└── images/
    ├── banners/               # Hình ảnh banner & quảng cáo
    └── products/              # Logo và hình ảnh thương hiệu
```

## 🚀 Hướng dẫn sử dụng

### Cách 1: Mở trực tiếp

1. Mở file `index.html` bằng trình duyệt web
2. Điều hướng qua các trang bằng menu navigation

### Cách 2: Sử dụng Live Server (Khuyến nghị)

1. Cài đặt extension **Live Server** trong VS Code
2. Click chuột phải vào file `index.html`
3. Chọn "Open with Live Server"

## 🎨 Tính năng nổi bật

### ✅ Responsive Design
- Tương thích với mọi thiết bị (Desktop, Tablet, Mobile)
- Sử dụng Bootstrap Grid System
- Media queries tối ưu

### ✅ Hiệu ứng động
- Smooth scrolling
- Hover effects
- Fade-in animations
- Loading states

### ✅ Giỏ hàng & Đơn hàng chuẩn RESTful
- Kết nối trực tiếp Node.js REST API
- Tự động đồng bộ giỏ hàng theo phiên người dùng
- Tính tổng tiền tự động & tra cứu trạng thái đơn hàng realtime
- Áp dụng mã giảm giá voucher

### ✅ Tìm kiếm & lọc
- Tìm kiếm theo tên
- Lọc theo nhiều tiêu chí
- Sắp xếp linh hoạt
- Phân trang

### ✅ Trải nghiệm người dùng
- Giao diện trực quan
- Navigation rõ ràng
- Breadcrumb
- Back to top button
- Thông báo (Notifications)

## 📊 Dữ liệu mẫu

Website đã được tích hợp sẵn dữ liệu mẫu về 8 sản phẩm điện thoại bao gồm:

- iPhone 15 Pro Max
- Samsung Galaxy S24 Ultra
- Xiaomi 14 Ultra
- OPPO Reno11 F
- Vivo V30e
- Realme 12 Pro+
- iPhone 14 Pro Max
- Samsung Galaxy Z Fold5

Mỗi sản phẩm có đầy đủ thông tin:
- Hình ảnh
- Giá cả, khuyến mãi
- Thông số kỹ thuật
- Mô tả chi tiết
- Đánh giá

## 🎯 Mã giảm giá có sẵn

Bạn có thể sử dụng các mã giảm giá sau trong giỏ hàng:

- `SALE10` - Giảm 10%
- `SALE20` - Giảm 20%
- `FREESHIP` - Miễn phí vận chuyển

## 🔧 Tùy chỉnh

### Thay đổi màu sắc chủ đạo

Mở file `css/style.css` và chỉnh sửa biến CSS:

```css
:root {
    --primary-color: #0066cc;
    --secondary-color: #ff6600;
    --success-color: #28a745;
    --danger-color: #dc3545;
}
```

### Thêm sản phẩm mới

Mở file `js/main.js` và thêm vào mảng `products`:

```javascript
{
    id: 9,
    name: 'Tên sản phẩm',
    brand: 'Hãng',
    price: 10000000,
    oldPrice: 12000000,
    discount: 17,
    image: 'link-hinh-anh',
    category: 'phone',
    ram: 8,
    storage: 128,
    rating: 5,
    hot: true,
    specs: { ... },
    description: '...'
}
```

## 📱 Tương thích trình duyệt

- ✅ Chrome (khuyến nghị)
- ✅ Firefox
- ✅ Safari
- ✅ Edge
- ✅ Opera

## 📝 Ghi chú

- Website sử dụng LocalStorage để lưu giỏ hàng
- Dữ liệu sản phẩm được lưu trong JavaScript (không cần database)
- Hình ảnh sản phẩm sử dụng link từ CDN
- Form liên hệ và đánh giá chỉ hiển thị thông báo (không gửi thật)

## 🎓 Mục đích học tập

Dự án này được xây dựng cho mục đích học tập và minh họa, phù hợp cho:

- Sinh viên học web development
- Người mới bắt đầu với HTML/CSS/JavaScript
- Thực hành Bootstrap framework
- Tham khảo xây dựng website thương mại điện tử

## 🤝 Đóng góp

Nếu bạn muốn cải thiện dự án, hãy:

1. Fork repository
2. Tạo branch mới
3. Commit thay đổi
4. Push lên branch
5. Tạo Pull Request

## 📧 Liên hệ

Nếu có thắc mắc hoặc góp ý, vui lòng liên hệ:

- **Email**: info@thegioididong.com
- **Hotline**: 1800.6789

## 📜 License

Dự án này được phát hành dưới MIT License.

---

**Made with ❤️ by Thế Giới Di Động Team**

*Chúc bạn học tập và phát triển thành công!* 🚀
