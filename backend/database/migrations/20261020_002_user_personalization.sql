-- =====================================================================
-- MIGRATION: 20261020_002_user_personalization.sql
-- Module: CÁ NHÂN HÓA NGƯỜI DÙNG (User Personalization & Experience)
-- Database: MySQL 8.0+
-- =====================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Sổ địa chỉ nhận hàng cá nhân hóa (user_addresses)
-- Cho phép 1 khách hàng lưu nhiều địa chỉ (nhà riêng, cơ quan...) và chọn địa chỉ mặc định khi checkout
CREATE TABLE IF NOT EXISTS `user_addresses` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT 'ID tài khoản sở hữu',
    `receiver_name` VARCHAR(100) NOT NULL COMMENT 'Họ tên người nhận hàng',
    `receiver_phone` VARCHAR(20) NOT NULL COMMENT 'Số điện thoại nhận hàng',
    `province` VARCHAR(100) NOT NULL COMMENT 'Tỉnh / Thành phố',
    `district` VARCHAR(100) NOT NULL COMMENT 'Quận / Huyện',
    `ward` VARCHAR(100) NOT NULL COMMENT 'Phường / Xã',
    `street_address` VARCHAR(255) NOT NULL COMMENT 'Số nhà, tên đường cụ thể',
    `address_type` ENUM('home', 'office', 'other') NOT NULL DEFAULT 'home' COMMENT 'Phân loại địa chỉ: Nhà riêng / Văn phòng / Khác',
    `is_default` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Đặt làm địa chỉ giao hàng mặc định (1: có, 0: không)',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_addresses_user_id` (`user_id`),
    INDEX `idx_addresses_default` (`user_id`, `is_default`),
    CONSTRAINT `fk_addresses_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Danh sách sản phẩm yêu thích (user_wishlists)
-- Lưu lại sản phẩm người dùng đã thả tim / quan tâm để xem lại và nhận thông báo giảm giá
CREATE TABLE IF NOT EXISTS `user_wishlists` (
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

-- 3. Lịch sử xem sản phẩm & Cá nhân hóa đề xuất (user_browsing_history)
-- Ghi nhận lịch sử sản phẩm đã xem (Recently Viewed) để hệ thống tự động gợi ý sản phẩm phù hợp
CREATE TABLE IF NOT EXISTS `user_browsing_history` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT 'ID người dùng',
    `product_id` BIGINT UNSIGNED NOT NULL COMMENT 'ID sản phẩm đã xem',
    `view_count` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Số lần người dùng xem sản phẩm này',
    `last_viewed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Thời điểm xem gần nhất',
    PRIMARY KEY (`id`),
    UNIQUE KEY `unique_user_product_history` (`user_id`, `product_id`),
    INDEX `idx_history_user_time` (`user_id`, `last_viewed_at`),
    CONSTRAINT `fk_history_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_history_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Sở thích & Thiết lập trải nghiệm cá nhân (user_preferences)
-- Lưu trữ cấu hình cá nhân hóa: Thương hiệu yêu thích, khoảng giá quan tâm, giao diện Dark/Light mode
CREATE TABLE IF NOT EXISTS `user_preferences` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL UNIQUE COMMENT 'ID người dùng',
    `favorite_brands` JSON DEFAULT NULL COMMENT 'Mảng hãng điện thoại yêu thích: ["Apple", "Samsung"]',
    `min_budget` DECIMAL(15, 2) DEFAULT 0.00 COMMENT 'Khoảng ngân sách tối thiểu người dùng quan tâm',
    `max_budget` DECIMAL(15, 2) DEFAULT 0.00 COMMENT 'Khoảng ngân sách tối đa người dùng quan tâm',
    `survey_data` JSON DEFAULT NULL COMMENT 'Dữ liệu khảo sát 6 câu hỏi (nhu cầu, RAM/ROM, màn hình, phụ kiện, săn sale)',
    `onboarding_completed` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Trạng thái đã hoàn thành khảo sát lần đầu (1: rồi, 0: chưa)',
    `theme_mode` ENUM('light', 'dark') NOT NULL DEFAULT 'light' COMMENT 'Chế độ giao diện cá nhân',
    `receive_promotions` TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Đồng ý nhận email/thông báo khuyến mãi cá nhân hóa',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_preferences_user` (`user_id`),
    CONSTRAINT `fk_preferences_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Hộp thư thông báo cá nhân hóa (user_notifications)
-- Nhận thông báo trạng thái đơn hàng của chính user, mã giảm giá độc quyền, thông báo hệ thống
CREATE TABLE IF NOT EXISTS `user_notifications` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT 'ID người dùng nhận thông báo',
    `title` VARCHAR(255) NOT NULL COMMENT 'Tiêu đề thông báo',
    `content` TEXT NOT NULL COMMENT 'Nội dung chi tiết thông báo',
    `type` ENUM('order', 'promotion', 'system') NOT NULL DEFAULT 'system' COMMENT 'Loại thông báo',
    `is_read` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Trạng thái đã đọc (1: đã đọc, 0: chưa đọc)',
    `link` VARCHAR(255) DEFAULT NULL COMMENT 'Đường dẫn liên kết khi người dùng click vào thông báo',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_notifications_user_read` (`user_id`, `is_read`),
    INDEX `idx_notifications_created` (`created_at`),
    CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
