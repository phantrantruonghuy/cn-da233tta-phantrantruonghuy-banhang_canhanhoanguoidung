-- =====================================================================
-- MIGRATION: 20261020_001_create_database_schema.sql
-- Hệ thống CSDL Bán Điện Thoại & Phụ Kiện (Thế Giới Di Động)
-- Database: MySQL 8.0+
-- =====================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Bảng Người dùng & Phân quyền (users)
CREATE TABLE IF NOT EXISTS `users` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL COMMENT 'Họ và tên người dùng',
    `email` VARCHAR(100) NOT NULL UNIQUE COMMENT 'Email đăng nhập',
    `phone` VARCHAR(20) NOT NULL UNIQUE COMMENT 'Số điện thoại',
    `password` VARCHAR(255) NOT NULL COMMENT 'Mật khẩu đã băm bcrypt',
    `role` ENUM('user', 'admin') NOT NULL DEFAULT 'user' COMMENT 'Vai trò người dùng',
    `avatar` VARCHAR(255) DEFAULT NULL COMMENT 'Đường dẫn file ảnh đại diện',
    `gender` ENUM('male', 'female', 'other') DEFAULT NULL COMMENT 'Giới tính',
    `birthday` DATE DEFAULT NULL COMMENT 'Ngày sinh',
    `address` VARCHAR(255) DEFAULT NULL COMMENT 'Địa chỉ liên hệ chính',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_users_email` (`email`),
    INDEX `idx_users_phone` (`phone`),
    INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Bảng Sản phẩm Điện thoại (products)
CREATE TABLE IF NOT EXISTS `products` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(255) NOT NULL COMMENT 'Tên sản phẩm điện thoại',
    `brand` VARCHAR(50) NOT NULL COMMENT 'Hãng sản xuất: Apple, Samsung, Xiaomi, OPPO...',
    `price` DECIMAL(15, 2) NOT NULL COMMENT 'Giá bán hiện tại',
    `old_price` DECIMAL(15, 2) DEFAULT 0.00 COMMENT 'Giá gốc trước giảm',
    `discount` INT DEFAULT 0 COMMENT '% Giảm giá',
    `image` VARCHAR(255) NOT NULL COMMENT 'Đường dẫn ảnh đại diện sản phẩm',
    `category` VARCHAR(50) DEFAULT 'phone' COMMENT 'Loại sản phẩm',
    `ram` INT DEFAULT NULL COMMENT 'Dung lượng RAM (GB)',
    `storage` INT DEFAULT NULL COMMENT 'Bộ nhớ trong (GB)',
    `rating` FLOAT DEFAULT 5.0 COMMENT 'Điểm đánh giá trung bình 1-5 sao',
    `hot` TINYINT(1) DEFAULT 0 COMMENT 'Sản phẩm nổi bật (1: có, 0: không)',
    `best_selling` TINYINT(1) DEFAULT 0 COMMENT 'Sản phẩm bán chạy',
    `view_count` INT UNSIGNED DEFAULT 0 COMMENT 'Tổng lượt xem sản phẩm',
    `specs` JSON DEFAULT NULL COMMENT 'Thông số kỹ thuật chi tiết dạng JSON',
    `description` TEXT DEFAULT NULL COMMENT 'Bài viết mô tả sản phẩm',
    `is_active` TINYINT(1) DEFAULT 1 COMMENT 'Trạng thái kinh doanh (1: active, 0: inactive)',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_products_brand` (`brand`),
    INDEX `idx_products_price` (`price`),
    INDEX `idx_products_hot` (`hot`),
    INDEX `idx_products_best_selling` (`best_selling`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Bảng Phụ kiện Điện thoại (accessories)
CREATE TABLE IF NOT EXISTS `accessories` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(255) NOT NULL COMMENT 'Tên phụ kiện',
    `type` VARCHAR(50) NOT NULL COMMENT 'Loại: sac-cap, tai-nghe, op-lung, pin-du-phong...',
    `price` DECIMAL(15, 2) NOT NULL COMMENT 'Giá bán hiện tại',
    `old_price` DECIMAL(15, 2) DEFAULT 0.00 COMMENT 'Giá gốc trước giảm',
    `image` VARCHAR(255) NOT NULL COMMENT 'Đường dẫn ảnh phụ kiện',
    `description` TEXT DEFAULT NULL COMMENT 'Mô tả phụ kiện',
    `rating` FLOAT DEFAULT 5.0 COMMENT 'Đánh giá trung bình',
    `is_active` TINYINT(1) DEFAULT 1 COMMENT 'Trạng thái',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_accessories_type` (`type`),
    INDEX `idx_accessories_price` (`price`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Bảng Đơn hàng (orders)
CREATE TABLE IF NOT EXISTS `orders` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `order_code` VARCHAR(50) NOT NULL UNIQUE COMMENT 'Mã đơn hàng hiển thị (VD: DH17290001)',
    `user_id` BIGINT UNSIGNED DEFAULT NULL COMMENT 'ID tài khoản đặt (NULL nếu khách vãng lai)',
    `customer_name` VARCHAR(100) NOT NULL COMMENT 'Tên người nhận',
    `customer_email` VARCHAR(100) DEFAULT NULL COMMENT 'Email người nhận',
    `customer_phone` VARCHAR(20) NOT NULL COMMENT 'Số điện thoại người nhận',
    `shipping_address` VARCHAR(255) NOT NULL COMMENT 'Địa chỉ giao hàng đầy đủ',
    `payment_method` ENUM('cod', 'banking', 'momo', 'card', 'vnpay', 'zalopay') NOT NULL DEFAULT 'cod' COMMENT 'Phương thức thanh toán',
    `payment_status` ENUM('unpaid', 'paid', 'refunded') NOT NULL DEFAULT 'unpaid' COMMENT 'Trạng thái thanh toán',
    `order_status` ENUM('pending', 'processing', 'shipping', 'completed', 'cancelled') NOT NULL DEFAULT 'pending' COMMENT 'Trạng thái đơn hàng',
    `total_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0.00 COMMENT 'Tổng tiền hàng trước giảm/phí',
    `shipping_fee` DECIMAL(15, 2) NOT NULL DEFAULT 0.00 COMMENT 'Phí giao hàng',
    `discount_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0.00 COMMENT 'Số tiền giảm giá / voucher',
    `final_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0.00 COMMENT 'Tổng tiền thanh toán cuối cùng',
    `notes` TEXT DEFAULT NULL COMMENT 'Ghi chú đơn hàng của khách',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_orders_user_id` (`user_id`),
    INDEX `idx_orders_code` (`order_code`),
    INDEX `idx_orders_status` (`order_status`),
    INDEX `idx_orders_created_at` (`created_at`),
    CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Bảng Chi tiết Đơn hàng (order_items)
CREATE TABLE IF NOT EXISTS `order_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT UNSIGNED NOT NULL COMMENT 'Khóa ngoại tham chiếu đơn hàng',
    `product_id` BIGINT UNSIGNED DEFAULT NULL COMMENT 'Khóa ngoại tham chiếu sản phẩm',
    `product_name` VARCHAR(255) NOT NULL COMMENT 'Tên sản phẩm tại thời điểm mua',
    `product_image` VARCHAR(255) DEFAULT NULL COMMENT 'Ảnh sản phẩm lưu trữ',
    `price` DECIMAL(15, 2) NOT NULL COMMENT 'Giá bán tại thời điểm đặt',
    `quantity` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Số lượng đặt mua',
    `subtotal` DECIMAL(15, 2) NOT NULL COMMENT 'Thành tiền = price * quantity',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_order_items_order_id` (`order_id`),
    INDEX `idx_order_items_product_id` (`product_id`),
    CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Bảng Đánh giá & Bình luận (reviews)
CREATE TABLE IF NOT EXISTS `reviews` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `product_id` BIGINT UNSIGNED NOT NULL COMMENT 'Mã sản phẩm được đánh giá',
    `user_id` BIGINT UNSIGNED DEFAULT NULL COMMENT 'Mã người dùng (nếu đã đăng nhập)',
    `name` VARCHAR(100) NOT NULL COMMENT 'Tên người đánh giá',
    `email` VARCHAR(100) DEFAULT NULL COMMENT 'Email người đánh giá',
    `phone` VARCHAR(20) DEFAULT NULL COMMENT 'SĐT người đánh giá',
    `rating` TINYINT UNSIGNED NOT NULL DEFAULT 5 COMMENT 'Số sao đánh giá (1-5)',
    `comment` TEXT NOT NULL COMMENT 'Nội dung nhận xét',
    `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'approved' COMMENT 'Trạng thái kiểm duyệt',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_reviews_product_id` (`product_id`),
    INDEX `idx_reviews_user_id` (`user_id`),
    INDEX `idx_reviews_status` (`status`),
    CONSTRAINT `fk_reviews_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_reviews_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Bảng Cấu hình hệ thống & Giao diện (settings)
CREATE TABLE IF NOT EXISTS `settings` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `key` VARCHAR(100) NOT NULL UNIQUE COMMENT 'Khóa cấu hình (vd: general, contact, banners)',
    `value` JSON NOT NULL COMMENT 'Dữ liệu cấu hình lưu trữ dạng JSON',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_settings_key` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
