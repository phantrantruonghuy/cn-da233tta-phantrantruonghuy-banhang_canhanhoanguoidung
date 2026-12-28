-- =====================================================================
-- HỆ THỐNG CƠ SỞ DỮ LIỆU DUY NHẤT: phone_store_db
-- Dự án: Website Bán Điện Thoại & Phụ Kiện (Thế Giới Di Động)
-- Bao gồm: CSDL Lõi + Toàn bộ tính năng Cá nhân hóa người dùng
-- Database Engine: MySQL 8.0+ / MariaDB (InnoDB, utf8mb4)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `phone_store_db` 
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `phone_store_db`;

SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------
-- 1. BẢNG NGƯỜI DÙNG & PHÂN QUYỀN (users)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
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
    `is_survey_completed` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Đánh dấu người dùng đã hoàn thành khảo sát lần đầu (1: rồi, 0: chưa)',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_users_email` (`email`),
    INDEX `idx_users_phone` (`phone`),
    INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. BẢNG SẢN PHẨM ĐIỆN THOẠI (products)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `products`;
CREATE TABLE `products` (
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

-- ---------------------------------------------------------------------
-- 3. BẢNG PHỤ KIỆN ĐIỆN THOẠI (accessories)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `accessories`;
CREATE TABLE `accessories` (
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

-- ---------------------------------------------------------------------
-- 4. BẢNG ĐƠN HÀNG (orders)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `orders`;
CREATE TABLE `orders` (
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

-- ---------------------------------------------------------------------
-- 5. BẢNG CHI TIẾT ĐƠN HÀNG (order_items)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `order_items`;
CREATE TABLE `order_items` (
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

-- ---------------------------------------------------------------------
-- 6. BẢNG ĐÁNH GIÁ & BÌNH LUẬN (reviews)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `reviews`;
CREATE TABLE `reviews` (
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

-- ---------------------------------------------------------------------
-- 7. BẢNG CẤU HÌNH HỆ THỐNG & GIAO DIỆN (settings)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `settings`;
CREATE TABLE `settings` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `key` VARCHAR(100) NOT NULL UNIQUE COMMENT 'Khóa cấu hình (vd: general, contact, banners)',
    `value` TEXT DEFAULT NULL COMMENT 'Giá trị cấu hình hệ thống',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_settings_key` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- CÁC BẢNG CÁ NHÂN HÓA NGƯỜI DÙNG (USER PERSONALIZATION)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 8. SỔ ĐỊA CHỈ NHẬN HÀNG CÁ NHÂN (user_addresses)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `user_addresses`;
CREATE TABLE `user_addresses` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT 'ID tài khoản sở hữu',
    `receiver_name` VARCHAR(100) NOT NULL COMMENT 'Họ tên người nhận hàng',
    `receiver_phone` VARCHAR(20) NOT NULL COMMENT 'Số điện thoại nhận hàng',
    `province` VARCHAR(100) NOT NULL COMMENT 'Tỉnh / Thành phố',
    `district` VARCHAR(100) NOT NULL COMMENT 'Quận / Huyện',
    `ward` VARCHAR(100) NOT NULL COMMENT 'Phường / Xã',
    `street_address` VARCHAR(255) NOT NULL COMMENT 'Số nhà, tên đường cụ thể',
    `address_type` ENUM('home', 'office', 'other') NOT NULL DEFAULT 'home' COMMENT 'Loại: Nhà riêng / Văn phòng / Khác',
    `is_default` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Địa chỉ mặc định (1: có, 0: không)',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_addresses_user_id` (`user_id`),
    INDEX `idx_addresses_default` (`user_id`, `is_default`),
    CONSTRAINT `fk_addresses_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 9. DANH SÁCH SẢN PHẨM YÊU THÍCH (user_wishlists)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `user_wishlists`;
CREATE TABLE `user_wishlists` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT 'ID người dùng',
    `product_id` BIGINT UNSIGNED NOT NULL COMMENT 'ID sản phẩm yêu thích',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `unique_user_product_wishlist` (`user_id`, `product_id`),
    INDEX `idx_wishlists_user` (`user_id`),
    INDEX `idx_wishlists_product` (`product_id`),
    CONSTRAINT `fk_wishlist_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_wishlist_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 10. LỊCH SỬ XEM & GỢI Ý CÁ NHÂN HÓA (user_browsing_history)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `user_browsing_history`;
CREATE TABLE `user_browsing_history` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT 'ID người dùng',
    `product_id` BIGINT UNSIGNED NOT NULL COMMENT 'ID sản phẩm đã xem',
    `view_count` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Số lần xem sản phẩm này',
    `dwell_seconds` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Tổng thời gian xem (giây)',
    `last_viewed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Thời điểm xem gần nhất',
    PRIMARY KEY (`id`),
    UNIQUE KEY `unique_user_product_history` (`user_id`, `product_id`),
    INDEX `idx_history_user_time` (`user_id`, `last_viewed_at`),
    CONSTRAINT `fk_history_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_history_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 11. SỞ THÍCH & THIẾT LẬP CÁ NHÂN (user_preferences)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `user_preferences`;
CREATE TABLE `user_preferences` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL UNIQUE COMMENT 'ID người dùng',
    `favorite_brands` JSON DEFAULT NULL COMMENT 'Mảng hãng yêu thích: ["Apple", "Samsung"]',
    `min_budget` DECIMAL(15, 2) DEFAULT 0.00 COMMENT 'Ngân sách tối thiểu quan tâm',
    `max_budget` DECIMAL(15, 2) DEFAULT 0.00 COMMENT 'Ngân sách tối đa quan tâm',
    `survey_data` JSON DEFAULT NULL COMMENT 'Dữ liệu khảo sát 6 câu hỏi (nhu cầu, RAM/ROM, màn hình, phụ kiện, săn sale)',
    `onboarding_completed` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Trạng thái đã hoàn thành khảo sát lần đầu (1: rồi, 0: chưa)',
    `theme_mode` ENUM('light', 'dark') NOT NULL DEFAULT 'light' COMMENT 'Chế độ giao diện cá nhân',
    `receive_promotions` TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Đồng ý nhận email/thông báo khuyến mãi',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_preferences_user` (`user_id`),
    CONSTRAINT `fk_preferences_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 12. HỘP THƯ THÔNG BÁO CÁ NHÂN HÓA (user_notifications)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `user_notifications`;
CREATE TABLE `user_notifications` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT 'ID người dùng nhận thông báo',
    `title` VARCHAR(255) NOT NULL COMMENT 'Tiêu đề thông báo',
    `content` TEXT NOT NULL COMMENT 'Nội dung chi tiết thông báo',
    `type` ENUM('order', 'promotion', 'system') NOT NULL DEFAULT 'system' COMMENT 'Loại thông báo',
    `is_read` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Trạng thái đã đọc (1: đã đọc, 0: chưa)',
    `link` VARCHAR(255) DEFAULT NULL COMMENT 'Link liên kết khi click thông báo',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_notifications_user_read` (`user_id`, `is_read`),
    INDEX `idx_notifications_created` (`created_at`),
    CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
