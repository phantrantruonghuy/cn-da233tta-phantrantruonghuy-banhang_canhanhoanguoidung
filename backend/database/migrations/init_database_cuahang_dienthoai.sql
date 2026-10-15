-- ============================================================
-- DATABASE: quanly_cuahangdidong (ĐỒ ÁN: CỬA HÀNG ĐIỆN THOẠI + CÁ NHÂN HÓA)
-- Kiến trúc: E-Commerce Công nghệ + Hệ thống Gợi ý Cá nhân hóa (AI Recommendation) + RAG Chatbot
-- ============================================================

CREATE DATABASE IF NOT EXISTS `quanly_cuahangdidong` 
DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `quanly_cuahangdidong`;

SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0;

-- --------------------------------------------------------
-- 1. BẢNG: vai_tro_he_thong (Phân quyền RBAC)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `vai_tro_he_thong`;
CREATE TABLE `vai_tro_he_thong` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ten_vai_tro` varchar(100) NOT NULL UNIQUE,
  `mo_ta` varchar(255),
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `vai_tro_he_thong` (`id`, `ten_vai_tro`, `mo_ta`) VALUES
(1, 'admin', 'Quản trị viên toàn hệ thống'),
(2, 'manager', 'Quản lý cửa hàng / sản phẩm / kho'),
(3, 'staff', 'Nhân viên bán hàng / xử lý đơn'),
(4, 'technician', 'Nhân viên kỹ thuật & bảo hành');

-- --------------------------------------------------------
-- 2. BẢNG: quyen_han
-- --------------------------------------------------------
DROP TABLE IF EXISTS `quyen_han`;
CREATE TABLE `quyen_han` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ten_quyen` varchar(100) NOT NULL UNIQUE,
  `mo_ta` varchar(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `quyen_han` (`id`, `ten_quyen`, `mo_ta`) VALUES
(1, 'view_dashboard', 'Xem báo cáo doanh thu & dashboard'),
(2, 'manage_products', 'Quản lý điện thoại, biến thể & thông số kỹ thuật'),
(3, 'manage_orders', 'Quản lý và cập nhật trạng thái đơn hàng'),
(4, 'manage_inventory', 'Quản lý kho & phiếu nhập hàng'),
(5, 'manage_warranty', 'Quản lý sổ bảo hành & tra cứu IMEI'),
(6, 'manage_customers', 'Quản lý thông tin khách hàng'),
(7, 'manage_ai_recommendation', 'Quản lý gợi ý cá nhân hóa & huấn luyện AI'),
(8, 'manage_chatbot', 'Quản lý tri thức RAG Chatbot'),
(9, 'manage_settings', 'Cài đặt hệ thống');

-- --------------------------------------------------------
-- 3. BẢNG: quyen_vai_tro
-- --------------------------------------------------------
DROP TABLE IF EXISTS `quyen_vai_tro`;
CREATE TABLE `quyen_vai_tro` (
  `role_id` int NOT NULL,
  `permission_id` int NOT NULL,
  PRIMARY KEY (`role_id`, `permission_id`),
  CONSTRAINT `fk_qvt_role` FOREIGN KEY (`role_id`) REFERENCES `vai_tro_he_thong` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_qvt_perm` FOREIGN KEY (`permission_id`) REFERENCES `quyen_han` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `quyen_vai_tro` (`role_id`, `permission_id`)
SELECT 1, id FROM `quyen_han`; -- Admin có toàn quyền

-- --------------------------------------------------------
-- 4. BẢNG: nhan_vien
-- --------------------------------------------------------
DROP TABLE IF EXISTS `nhan_vien`;
CREATE TABLE `nhan_vien` (
  `ma_nhan_vien` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ten_nhan_vien` varchar(150) NOT NULL,
  `tai_khoan` varchar(100) UNIQUE NOT NULL,
  `mat_khau_hash` varchar(255) NOT NULL,
  `email` varchar(255),
  `so_dien_thoai` varchar(20),
  `vai_tro_id` int DEFAULT 3,
  `anh_dai_dien` varchar(500),
  `trang_thai` tinyint DEFAULT 1 COMMENT '1: hoạt động, 0: khóa',
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_nhanvien_vaitro` FOREIGN KEY (`vai_tro_id`) REFERENCES `vai_tro_he_thong` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `nhan_vien` (`ma_nhan_vien`, `ten_nhan_vien`, `tai_khoan`, `mat_khau_hash`, `email`, `vai_tro_id`) VALUES
(1, 'Quản Trị Viên', 'admin', '$2a$10$YourHashedPasswordHere', 'admin@dienthoai.vn', 1),
(2, 'Nhân Viên Bán Hàng', 'sales1', '$2a$10$YourHashedPasswordHere', 'sales@dienthoai.vn', 3);

-- --------------------------------------------------------
-- 5. BẢNG: nguoi_dung (Khách hàng)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `nguoi_dung`;
CREATE TABLE `nguoi_dung` (
  `ma_nguoi_dung` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ten_nguoi_dung` varchar(150) NOT NULL,
  `email` varchar(255) UNIQUE NOT NULL,
  `so_dien_thoai` varchar(20),
  `mat_khau_hash` varchar(255),
  `gioi_tinh` enum('nam','nu','khac') DEFAULT 'khac',
  `ngay_sinh` date,
  `anh_dai_dien` varchar(500),
  `google_id` varchar(255),
  `trang_thai` tinyint DEFAULT 1,
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `nguoi_dung` (`ma_nguoi_dung`, `ten_nguoi_dung`, `email`, `so_dien_thoai`, `mat_khau_hash`, `gioi_tinh`) VALUES
(1, 'Nguyễn Văn An', 'an.nguyen@gmail.com', '0901234567', '$2a$10$hashUserPass1', 'nam'),
(2, 'Trần Thị Bích', 'bich.tran@gmail.com', '0987654321', '$2a$10$hashUserPass2', 'nu');

-- --------------------------------------------------------
-- 6. BẢNG: dia_chi_giao_hang (1 Khách hàng - Nhiều địa chỉ)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `dia_chi_giao_hang`;
CREATE TABLE `dia_chi_giao_hang` (
  `ma_dia_chi` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_nguoi_dung` int NOT NULL,
  `ho_ten_nguoi_nhan` varchar(150) NOT NULL,
  `so_dien_thoai` varchar(20) NOT NULL,
  `tinh_thanh` varchar(100) NOT NULL,
  `quan_huyen` varchar(100) NOT NULL,
  `phuong_xa` varchar(100) NOT NULL,
  `dia_chi_chi_tiet` varchar(255) NOT NULL,
  `mac_dinh` tinyint DEFAULT 0,
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_diachi_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 7. BẢNG: thuong_hieu (Brands)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `thuong_hieu`;
CREATE TABLE `thuong_hieu` (
  `ma_thuong_hieu` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ten_thuong_hieu` varchar(100) NOT NULL UNIQUE,
  `slug` varchar(120) NOT NULL UNIQUE,
  `logo` varchar(500),
  `xuat_xu` varchar(100),
  `mo_ta` text,
  `trang_thai` tinyint DEFAULT 1,
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `thuong_hieu` (`ma_thuong_hieu`, `ten_thuong_hieu`, `slug`, `xuat_xu`) VALUES
(1, 'Apple', 'apple', 'Mỹ'),
(2, 'Samsung', 'samsung', 'Hàn Quốc'),
(3, 'Xiaomi', 'xiaomi', 'Trung Quốc'),
(4, 'OPPO', 'oppo', 'Trung Quốc'),
(5, 'ASUS ROG', 'asus-rog', 'Đài Loan');

-- --------------------------------------------------------
-- 8. BẢNG: danh_muc (Categories)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `danh_muc`;
CREATE TABLE `danh_muc` (
  `ma_danh_muc` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ten_danh_muc` varchar(150) NOT NULL,
  `slug` varchar(170) NOT NULL UNIQUE,
  `ma_danh_muc_cha` int DEFAULT NULL,
  `mo_ta` text,
  `hinh_anh` varchar(500),
  `trang_thai` tinyint DEFAULT 1,
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_danhmuc_cha` FOREIGN KEY (`ma_danh_muc_cha`) REFERENCES `danh_muc` (`ma_danh_muc`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `danh_muc` (`ma_danh_muc`, `ten_danh_muc`, `slug`, `ma_danh_muc_cha`) VALUES
(1, 'Điện thoại thông minh', 'dien-thoai-thong-minh', NULL),
(2, 'Máy tính bảng', 'may-tinh-bang', NULL),
(3, 'Phụ kiện điện thoại', 'phu-kien-dien-thoai', NULL),
(4, 'Củ sạc & Cáp sạc', 'cu-sac-cap-sac', 3),
(5, 'Ốp lưng & Kính cường lực', 'op-lung-kinh-cuong-luc', 3),
(6, 'Tai nghe & Âm thanh', 'tai-nghe-am-thanh', 3);

-- --------------------------------------------------------
-- 9. BẢNG: san_pham (Điện thoại / Thiết bị chính)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `san_pham`;
CREATE TABLE `san_pham` (
  `ma_san_pham` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ten_san_pham` varchar(200) NOT NULL,
  `slug` varchar(255) NOT NULL UNIQUE,
  `ma_thuong_hieu` int NOT NULL,
  `ma_danh_muc` int NOT NULL,
  `mo_ta_ngan` text,
  `bai_viet_danh_gia` longtext,
  `anh_dai_dien` varchar(500),
  `thoi_gian_bao_hanh` int DEFAULT 12 COMMENT 'Số tháng bảo hành mặc định',
  `is_featured` tinyint DEFAULT 0 COMMENT '1: Sản phẩm nổi bật',
  `trang_thai` tinyint DEFAULT 1 COMMENT '1: Đang bán, 0: Ngừng kinh doanh',
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sp_thuonghieu` FOREIGN KEY (`ma_thuong_hieu`) REFERENCES `thuong_hieu` (`ma_thuong_hieu`),
  CONSTRAINT `fk_sp_danhmuc` FOREIGN KEY (`ma_danh_muc`) REFERENCES `danh_muc` (`ma_danh_muc`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `san_pham` (`ma_san_pham`, `ten_san_pham`, `slug`, `ma_thuong_hieu`, `ma_danh_muc`, `mo_ta_ngan`, `anh_dai_dien`, `is_featured`) VALUES
(1, 'iPhone 15 Pro Max', 'iphone-15-pro-max', 1, 1, 'Khung viền Titan siêu nhẹ, Chip A17 Pro mạnh mẽ, Camera Zoom quang học 5x.', 'iphone_15_prm.jpg', 1),
(2, 'Samsung Galaxy S24 Ultra', 'samsung-galaxy-s24-ultra', 2, 1, 'Quyền năng Galaxy AI, Bút S-Pen tích hợp, Khung viền Titan, Camera 200MP.', 'galaxy_s24_ultra.jpg', 1),
(3, 'Xiaomi 14', 'xiaomi-14', 3, 1, 'Ống kính quang học Leica Summilux, Snapdragon 8 Gen 3, Sạc nhanh 90W.', 'xiaomi_14.jpg', 0),
(4, 'Củ sạc nhanh Apple 20W Type-C', 'cu-sac-nhanh-apple-20w', 1, 4, 'Sạc nhanh chuẩn Power Delivery chính hãng Apple.', 'sac_apple_20w.jpg', 0);

-- --------------------------------------------------------
-- 10. BẢNG: bien_the_san_pham (SKU / Màu sắc / Bộ nhớ / Giá)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `bien_the_san_pham`;
CREATE TABLE `bien_the_san_pham` (
  `ma_bien_the` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_san_pham` int NOT NULL,
  `sku` varchar(100) UNIQUE NOT NULL,
  `ram` varchar(50) DEFAULT NULL COMMENT '8GB, 12GB, 16GB...',
  `bo_nho_trong` varchar(50) DEFAULT NULL COMMENT '128GB, 256GB, 512GB, 1TB...',
  `mau_sac` varchar(100) NOT NULL COMMENT 'Titan Tự Nhiên, Titan Đen, Xanh Sapphire...',
  `ma_mau_hex` varchar(20) DEFAULT NULL COMMENT '#f5f5f0',
  `gia_goc` decimal(14,2) NOT NULL,
  `gia_ban` decimal(14,2) NOT NULL,
  `so_luong_ton` int NOT NULL DEFAULT 0,
  `anh_bien_the` varchar(500),
  `trang_thai` tinyint DEFAULT 1,
  CONSTRAINT `fk_bienthe_sanpham` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma_san_pham`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `bien_the_san_pham` (`ma_bien_the`, `ma_san_pham`, `sku`, `ram`, `bo_nho_trong`, `mau_sac`, `gia_goc`, `gia_ban`, `so_luong_ton`) VALUES
(1, 1, 'IP15PM-256-NAT', '8GB', '256GB', 'Titan Tự Nhiên', 34990000, 29490000, 25),
(2, 1, 'IP15PM-512-BLU', '8GB', '512GB', 'Titan Xanh', 40990000, 35990000, 15),
(3, 2, 'S24U-256-GRY', '12GB', '256GB', 'Xám Titan', 33990000, 27990000, 20),
(4, 3, 'XM14-256-BLK', '12GB', '256GB', 'Đen Nhám', 22990000, 19990000, 30),
(5, 4, 'AP-20W-WHT', NULL, NULL, 'Trắng', 590000, 490000, 100);

-- --------------------------------------------------------
-- 11. BẢNG: thong_so_ky_thuat (Tech Specs - Phục vụ Lọc & AI)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `thong_so_ky_thuat`;
CREATE TABLE `thong_so_ky_thuat` (
  `ma_thong_so` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_san_pham` int NOT NULL UNIQUE,
  `kich_thuoc_man_hinh` varchar(100) COMMENT '6.7 inch, 6.36 inch...',
  `cong_nghe_man_hinh` varchar(150) COMMENT 'LTPO Super Retina XDR OLED, Dynamic AMOLED 2X',
  `do_phan_giai` varchar(100) COMMENT '2796 x 1290 Pixels',
  `tan_so_quet` int DEFAULT 120 COMMENT '60Hz, 90Hz, 120Hz, 144Hz',
  `he_dieu_hanh` varchar(100) COMMENT 'iOS 17, Android 14',
  `chipset` varchar(150) NOT NULL COMMENT 'Apple A17 Pro, Snapdragon 8 Gen 3',
  `gpu` varchar(100),
  `camera_sau` varchar(255) COMMENT 'Chính 48MP & Phụ 12MP, 12MP',
  `camera_truoc` varchar(100) COMMENT '12MP',
  `dung_luong_pin` int NOT NULL COMMENT 'mAh: 4422, 5000',
  `cong_suat_sac_toi_da` int DEFAULT 20 COMMENT 'W: 20W, 45W, 90W',
  `chuan_khang_nuoc` varchar(50) DEFAULT 'IP68',
  `mang_di_dong` varchar(50) DEFAULT '5G',
  `so_khe_sim` varchar(100) DEFAULT '1 Nano SIM + 1 eSIM',
  `trong_luong` varchar(50) COMMENT '221g',
  CONSTRAINT `fk_thongso_sanpham` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma_san_pham`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `thong_so_ky_thuat` (`ma_san_pham`, `kich_thuoc_man_hinh`, `cong_nghe_man_hinh`, `tan_so_quet`, `he_dieu_hanh`, `chipset`, `camera_sau`, `camera_truoc`, `dung_luong_pin`, `cong_suat_sac_toi_da`) VALUES
(1, '6.7 inch', 'Super Retina XDR OLED', 120, 'iOS 17', 'Apple A17 Pro', 'Chính 48MP & Tele 12MP, Góc siêu rộng 12MP', '12MP', 4422, 27),
(2, '6.8 inch', 'Dynamic AMOLED 2X', 120, 'Android 14', 'Snapdragon 8 Gen 3 for Galaxy', '200MP + 50MP + 12MP + 10MP', '12MP', 5000, 45),
(3, '6.36 inch', 'LTPO OLED 1.5K', 120, 'Android 14 (HyperOS)', 'Snapdragon 8 Gen 3', 'Leica 50MP + 50MP + 50MP', '32MP', 4610, 90);

-- --------------------------------------------------------
-- 12. BẢNG: anh_san_pham
-- --------------------------------------------------------
DROP TABLE IF EXISTS `anh_san_pham`;
CREATE TABLE `anh_san_pham` (
  `ma_anh` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_san_pham` int NOT NULL,
  `ma_bien_the` int DEFAULT NULL,
  `duong_dan_anh` varchar(500) NOT NULL,
  `thu_tu` int DEFAULT 0,
  CONSTRAINT `fk_anh_sanpham` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma_san_pham`) ON DELETE CASCADE,
  CONSTRAINT `fk_anh_bienthe` FOREIGN KEY (`ma_bien_the`) REFERENCES `bien_the_san_pham` (`ma_bien_the`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 13. BẢNG: gio_hang & chi_tiet_gio_hang
-- --------------------------------------------------------
DROP TABLE IF EXISTS `gio_hang`;
CREATE TABLE `gio_hang` (
  `ma_gio_hang` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_nguoi_dung` int NOT NULL,
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_giohang_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `chi_tiet_gio_hang`;
CREATE TABLE `chi_tiet_gio_hang` (
  `ma_chi_tiet` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_gio_hang` int NOT NULL,
  `ma_bien_the` int NOT NULL,
  `so_luong` int NOT NULL DEFAULT 1,
  `gia_tai_thoi_diem` decimal(14,2) NOT NULL,
  CONSTRAINT `fk_ctgh_giohang` FOREIGN KEY (`ma_gio_hang`) REFERENCES `gio_hang` (`ma_gio_hang`) ON DELETE CASCADE,
  CONSTRAINT `fk_ctgh_bienthe` FOREIGN KEY (`ma_bien_the`) REFERENCES `bien_the_san_pham` (`ma_bien_the`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 14. BẢNG: khuyen_mai (Vouchers)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `khuyen_mai`;
CREATE TABLE `khuyen_mai` (
  `ma_khuyen_mai` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_code` varchar(50) UNIQUE NOT NULL,
  `tieu_de` varchar(150) NOT NULL,
  `mo_ta` text,
  `loai_giam_gia` enum('percentage','fixed_amount') NOT NULL,
  `gia_tri` decimal(12,2) NOT NULL,
  `don_hang_toi_thieu` decimal(14,2) DEFAULT 0,
  `giam_toi_da` decimal(14,2) DEFAULT NULL,
  `ngay_bat_dau` datetime NOT NULL,
  `ngay_ket_thuc` datetime NOT NULL,
  `so_luong_gioi_han` int DEFAULT 100,
  `so_luong_da_dung` int DEFAULT 0,
  `trang_thai` tinyint DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `khuyen_mai` (`ma_code`, `tieu_de`, `loai_giam_gia`, `gia_tri`, `don_hang_toi_thieu`, `ngay_bat_dau`, `ngay_ket_thuc`) VALUES
('FLAGSHIP1TR', 'Giảm 1 triệu cho đơn hàng Flagship', 'fixed_amount', 1000000, 20000000, '2024-01-01', '2026-12-31'),
('PHUKIEN10', 'Giảm 10% khi mua phụ kiện', 'percentage', 10, 200000, '2024-01-01', '2026-12-31');

-- --------------------------------------------------------
-- 15. BẢNG: don_hang (Orders)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `don_hang`;
CREATE TABLE `don_hang` (
  `ma_don_hang` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_don_hang_code` varchar(50) UNIQUE NOT NULL,
  `ma_nguoi_dung` int DEFAULT NULL,
  `ho_ten_nguoi_nhan` varchar(150) NOT NULL,
  `so_dien_thoai_nhan` varchar(20) NOT NULL,
  `dia_chi_nhan_hang` varchar(300) NOT NULL,
  `tong_tien_hang` decimal(14,2) NOT NULL,
  `phi_van_chuyen` decimal(12,2) DEFAULT 0,
  `tien_giam_gia` decimal(14,2) DEFAULT 0,
  `tong_thanh_toan` decimal(14,2) NOT NULL,
  `phuong_thuc_thanh_toan` enum('cod','vnpay','momo','bank_transfer') DEFAULT 'cod',
  `trang_thai_thanh_toan` enum('chua_thanh_toan','da_thanh_toan','hoan_tien') DEFAULT 'chua_thanh_toan',
  `trang_thai_don_hang` enum('cho_xac_nhan','da_xac_nhan','dang_dong_goi','dang_giao','giao_thanh_cong','da_huy','tra_hang') DEFAULT 'cho_xac_nhan',
  `ma_khuyen_mai` varchar(50) DEFAULT NULL,
  `ghi_chu` text,
  `thoi_gian_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  `thoi_gian_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_donhang_nguoidung` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `don_hang` (`ma_don_hang`, `ma_don_hang_code`, `ma_nguoi_dung`, `ho_ten_nguoi_nhan`, `so_dien_thoai_nhan`, `dia_chi_nhan_hang`, `tong_tien_hang`, `tong_thanh_toan`, `trang_thai_thanh_toan`, `trang_thai_don_hang`) VALUES
(1, 'DH-202410-001', 1, 'Nguyễn Văn An', '0901234567', '123 Đường Nguyễn Huệ, Quận 1, TP.HCM', 29490000, 29490000, 'da_thanh_toan', 'giao_thanh_cong');

-- --------------------------------------------------------
-- 16. BẢNG: chi_tiet_don_hang
-- --------------------------------------------------------
DROP TABLE IF EXISTS `chi_tiet_don_hang`;
CREATE TABLE `chi_tiet_don_hang` (
  `ma_ct_don` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_don_hang` int NOT NULL,
  `ma_bien_the` int NOT NULL,
  `ten_san_pham_luc_mua` varchar(200) NOT NULL,
  `phien_ban_luc_mua` varchar(150),
  `so_luong` int NOT NULL DEFAULT 1,
  `don_gia` decimal(14,2) NOT NULL,
  `thanh_tien` decimal(14,2) NOT NULL,
  CONSTRAINT `fk_ctdon_donhang` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma_don_hang`) ON DELETE CASCADE,
  CONSTRAINT `fk_ctdon_bienthe` FOREIGN KEY (`ma_bien_the`) REFERENCES `bien_the_san_pham` (`ma_bien_the`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `chi_tiet_don_hang` (`ma_ct_don`, `ma_don_hang`, `ma_bien_the`, `ten_san_pham_luc_mua`, `phien_ban_luc_mua`, `so_luong`, `don_gia`, `thanh_tien`) VALUES
(1, 1, 1, 'iPhone 15 Pro Max', '256GB - Titan Tự Nhiên', 1, 29490000, 29490000);

-- --------------------------------------------------------
-- 17. BẢNG: so_bao_hanh (Quản lý Bảo hành theo IMEI/Serial)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `so_bao_hanh`;
CREATE TABLE `so_bao_hanh` (
  `ma_bao_hanh` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_don_hang` int NOT NULL,
  `ma_bien_the` int NOT NULL,
  `imei_serial` varchar(50) UNIQUE NOT NULL,
  `ngay_kich_hoat` date NOT NULL,
  `ngay_het_han` date NOT NULL,
  `trang_thai` enum('con_han','het_han','dang_sua_chua') DEFAULT 'con_han',
  `ghi_chu` text,
  CONSTRAINT `fk_baohanh_donhang` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma_don_hang`) ON DELETE CASCADE,
  CONSTRAINT `fk_baohanh_bienthe` FOREIGN KEY (`ma_bien_the`) REFERENCES `bien_the_san_pham` (`ma_bien_the`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `so_bao_hanh` (`ma_don_hang`, `ma_bien_the`, `imei_serial`, `ngay_kich_hoat`, `ngay_het_han`, `trang_thai`) VALUES
(1, 1, '356891234567890', '2024-05-10', '2025-05-10', 'con_han');

-- --------------------------------------------------------
-- 18. BẢNG: thanh_toan
-- --------------------------------------------------------
DROP TABLE IF EXISTS `thanh_toan`;
CREATE TABLE `thanh_toan` (
  `ma_thanh_toan` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_don_hang` int NOT NULL,
  `so_tien` decimal(14,2) NOT NULL,
  `phuong_thuc` varchar(50) NOT NULL COMMENT 'vnpay, momo, cod, bank',
  `ma_giao_dich_cong` varchar(255),
  `trang_thai` enum('pending','success','failed') DEFAULT 'pending',
  `thoi_gian_thanh_toan` datetime,
  `thong_tin_phan_hoi` text,
  CONSTRAINT `fk_thanhtoan_donhang` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma_don_hang`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 19. BẢNG: nha_cung_cap & phieu_nhap (Quản lý Nhập Kho)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `nha_cung_cap`;
CREATE TABLE `nha_cung_cap` (
  `ma_nha_cung_cap` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ten_nha_cung_cap` varchar(255) NOT NULL,
  `so_dien_thoai` varchar(20),
  `email` varchar(100),
  `dia_chi` text,
  `trang_thai` enum('dang_hop_tac','ngung_hop_tac') DEFAULT 'dang_hop_tac',
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `nha_cung_cap` (`ten_nha_cung_cap`, `so_dien_thoai`, `email`, `dia_chi`) VALUES
('FPT Synnex', '0287300000', 'contact@synnex.fpt.vn', 'Quận 7, TP.HCM'),
('Digiworld Corporation', '02839290059', 'info@dgw.com.vn', 'Quận 3, TP.HCM');

DROP TABLE IF EXISTS `phieu_nhap`;
CREATE TABLE `phieu_nhap` (
  `ma_phieu_nhap` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_nha_cung_cap` int,
  `ma_nhan_vien` int,
  `tong_tien` decimal(15,2) DEFAULT 0,
  `ghi_chu` text,
  `trang_thai` enum('cho_nhap','hoan_tat','huy') DEFAULT 'hoan_tat',
  `ngay_nhap` datetime DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_phieunhap_ncc` FOREIGN KEY (`ma_nha_cung_cap`) REFERENCES `nha_cung_cap` (`ma_nha_cung_cap`) ON DELETE SET NULL,
  CONSTRAINT `fk_phieunhap_nv` FOREIGN KEY (`ma_nhan_vien`) REFERENCES `nhan_vien` (`ma_nhan_vien`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `chi_tiet_phieu_nhap`;
CREATE TABLE `chi_tiet_phieu_nhap` (
  `ma_chi_tiet` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_phieu_nhap` int NOT NULL,
  `ma_bien_the` int NOT NULL,
  `so_luong_nhap` int NOT NULL,
  `gia_nhap` decimal(14,2) NOT NULL,
  `thanh_tien` decimal(15,2) NOT NULL,
  CONSTRAINT `fk_ctpn_phieu` FOREIGN KEY (`ma_phieu_nhap`) REFERENCES `phieu_nhap` (`ma_phieu_nhap`) ON DELETE CASCADE,
  CONSTRAINT `fk_ctpn_bienthe` FOREIGN KEY (`ma_bien_the`) REFERENCES `bien_the_san_pham` (`ma_bien_the`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- PHÂN HỆ CÁ NHÂN HÓA NGƯỜI DÙNG & AI (TRỌNG TÂM ĐỒ ÁN)
-- ========================================================

-- --------------------------------------------------------
-- 20. BẢNG: hanh_vi_nguoi_dung (User Behavior Tracking)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `hanh_vi_nguoi_dung`;
CREATE TABLE `hanh_vi_nguoi_dung` (
  `id` bigint NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_nguoi_dung` int DEFAULT NULL COMMENT 'NULL nếu khách vãng lai',
  `session_id` varchar(100) NOT NULL COMMENT 'Theo dõi theo phiên trình duyệt',
  `ma_san_pham` int DEFAULT NULL,
  `ma_bien_the` int DEFAULT NULL,
  `hanh_vi` enum('view','click','search','filter','compare','add_to_cart','purchase','share') NOT NULL,
  `thoi_gian_xem_giay` int DEFAULT 0 COMMENT 'Thời gian dừng trên trang (Dwell time)',
  `thiet_bi` varchar(50) DEFAULT 'desktop',
  `thong_tin_bo_sung` JSON COMMENT 'Bộ lọc giá, từ khóa tìm kiếm, v.v.',
  `thoi_gian` datetime DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_hv_user` (`ma_nguoi_dung`),
  INDEX `idx_hv_sp` (`ma_san_pham`),
  INDEX `idx_hv_action` (`hanh_vi`),
  CONSTRAINT `fk_hv_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE CASCADE,
  CONSTRAINT `fk_hv_sp` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma_san_pham`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `hanh_vi_nguoi_dung` (`ma_nguoi_dung`, `session_id`, `ma_san_pham`, `hanh_vi`, `thoi_gian_xem_giay`) VALUES
(1, 'sess_abc123', 1, 'view', 120),
(1, 'sess_abc123', 1, 'add_to_cart', 0),
(1, 'sess_abc123', 1, 'purchase', 0),
(2, 'sess_xyz789', 2, 'view', 200),
(2, 'sess_xyz789', 3, 'compare', 90);

-- --------------------------------------------------------
-- 21. BẢNG: so_thich_nguoi_dung (Chân dung khách hàng)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `so_thich_nguoi_dung`;
CREATE TABLE `so_thich_nguoi_dung` (
  `ma_so_thich` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_nguoi_dung` int NOT NULL UNIQUE,
  `khoang_gia_quan_tam` enum('duoi_5tr','5_10tr','10_20tr','tren_20tr') DEFAULT 'tren_20tr',
  `thuong_hieu_yeu_thich` JSON COMMENT 'Mảng tên hãng: ["Apple", "Samsung"]',
  `uu_tien_chinh` enum('gaming','camera','pin_trau','thiet_ke','cong_viec') DEFAULT 'camera',
  `he_dieu_hanh_quen_dung` enum('iOS','Android','ca_hai') DEFAULT 'iOS',
  `ngay_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sothich_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `so_thich_nguoi_dung` (`ma_nguoi_dung`, `khoang_gia_quan_tam`, `thuong_hieu_yeu_thich`, `uu_tien_chinh`, `he_dieu_hanh_quen_dung`) VALUES
(1, 'tren_20tr', '["Apple"]', 'camera', 'iOS'),
(2, 'tren_20tr', '["Samsung", "Xiaomi"]', 'gaming', 'Android');

-- --------------------------------------------------------
-- 22. BẢNG: san_pham_embedding & user_embedding (AI Vectors)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `san_pham_embedding`;
CREATE TABLE `san_pham_embedding` (
  `ma_san_pham` int NOT NULL PRIMARY KEY,
  `vector` JSON NOT NULL COMMENT 'Vector đặc trưng: [Giá chuẩn hóa, Điểm CPU, Điểm Camera, Điểm Pin, Hãng OS]',
  `ngay_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_emb_sp` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma_san_pham`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `san_pham_embedding` (`ma_san_pham`, `vector`) VALUES
(1, '[0.95, 0.98, 0.96, 0.85, 1.0]'),
(2, '[0.92, 0.97, 0.99, 0.95, 0.0]'),
(3, '[0.65, 0.95, 0.88, 0.90, 0.0]');

DROP TABLE IF EXISTS `user_embedding`;
CREATE TABLE `user_embedding` (
  `ma_nguoi_dung` int NOT NULL PRIMARY KEY,
  `vector` JSON NOT NULL COMMENT 'Vector biểu diễn sở thích suy diễn từ lịch sử',
  `ngay_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_emb_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `user_embedding` (`ma_nguoi_dung`, `vector`) VALUES
(1, '[0.90, 0.95, 0.95, 0.80, 0.9]'),
(2, '[0.85, 0.96, 0.90, 0.92, 0.1]');

-- --------------------------------------------------------
-- 23. BẢNG: goi_y_san_pham (Recommendation Results)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `goi_y_san_pham`;
CREATE TABLE `goi_y_san_pham` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_nguoi_dung` int NOT NULL,
  `ma_san_pham` int NOT NULL,
  `loai_goi_y` enum('danh_cho_ban','cung_phan_khuc','phu_kien_kem_theo','mua_nhieu_nhat') NOT NULL,
  `diem_tuong_quan` float DEFAULT 0 COMMENT 'Điểm Cosine Similarity (0 -> 1)',
  `ly_do_goi_y` varchar(255) COMMENT 'Ví dụ: Vì bạn quan tâm Flagship Apple',
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_goiy_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE CASCADE,
  CONSTRAINT `fk_goiy_sp` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma_san_pham`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `goi_y_san_pham` (`ma_nguoi_dung`, `ma_san_pham`, `loai_goi_y`, `diem_tuong_quan`, `ly_do_goi_y`) VALUES
(1, 4, 'phu_kien_kem_theo', 0.98, 'Phụ kiện tương thích tốt nhất với iPhone 15 Pro Max của bạn'),
(2, 3, 'cung_phan_khuc', 0.92, 'Cùng trang bị Snapdragon 8 Gen 3 tương tự Galaxy S24 Ultra');

-- --------------------------------------------------------
-- 24. BẢNG: so_sanh_san_pham (Thống kê nhu cầu so sánh)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `so_sanh_san_pham`;
CREATE TABLE `so_sanh_san_pham` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_nguoi_dung` int DEFAULT NULL,
  `ma_san_pham_1` int NOT NULL,
  `ma_san_pham_2` int NOT NULL,
  `thoi_gian` datetime DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sosanh_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE SET NULL,
  CONSTRAINT `fk_sosanh_sp1` FOREIGN KEY (`ma_san_pham_1`) REFERENCES `san_pham` (`ma_san_pham`) ON DELETE CASCADE,
  CONSTRAINT `fk_sosanh_sp2` FOREIGN KEY (`ma_san_pham_2`) REFERENCES `san_pham` (`ma_san_pham`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- PHÂN HỆ RAG CHATBOT & HỖ TRỢ KHÁCH HÀNG
-- ========================================================

-- --------------------------------------------------------
-- 25. BẢNG: tri_thuc_chatbot (Knowledge Base)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `tri_thuc_chatbot`;
CREATE TABLE `tri_thuc_chatbot` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `tieu_de` varchar(255) NOT NULL,
  `noi_dung` text NOT NULL,
  `embedding` JSON DEFAULT NULL,
  `loai` enum('tu_van_may','chinh_sach_bao_hanh','tra_gop','khuyen_mai','faq') DEFAULT 'faq',
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `tri_thuc_chatbot` (`tieu_de`, `noi_dung`, `loai`) VALUES
('Chính sách bảo hành', 'Bảo hành 12 tháng chính hãng. Lỗi 1 đổi 1 trong 30 ngày đầu nếu phát sinh lỗi từ nhà sản xuất.', 'chinh_sach_bao_hanh'),
('Chính sách trả góp 0%', 'Hỗ trợ trả góp lãi suất 0% qua thẻ tín dụng liên kết 25 ngân hàng hoặc duyệt hồ sơ online qua CCCD gắn chip.', 'tra_gop'),
('Tư vấn điện thoại chụp ảnh đẹp', 'Nếu bạn ưu tiên camera, iPhone 15 Pro Max (Zoom 5x) và Samsung S24 Ultra (Mắt thần bóng đêm 200MP) là 2 sự lựa chọn hàng đầu.', 'tu_van_may');

-- --------------------------------------------------------
-- 26. BẢNG: chatbot_session & lich_su_chatbot
-- --------------------------------------------------------
DROP TABLE IF EXISTS `chatbot_session`;
CREATE TABLE `chatbot_session` (
  `session_id` varchar(100) NOT NULL PRIMARY KEY,
  `ma_nguoi_dung` int DEFAULT NULL,
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_chatsession_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `lich_su_chatbot`;
CREATE TABLE `lich_su_chatbot` (
  `ma_tin_nhan` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `session_id` varchar(100) NOT NULL,
  `ma_nguoi_dung` int DEFAULT NULL,
  `nguoi_gui` enum('user','bot') NOT NULL,
  `noi_dung` text NOT NULL,
  `metadata_san_pham` JSON COMMENT 'Danh sách ID sản phẩm bot trích dẫn trong câu trả lời',
  `thoi_diem_chat` datetime DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_chatbot_session` FOREIGN KEY (`session_id`) REFERENCES `chatbot_session` (`session_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_chatbot_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- PHÂN HỆ ĐÁNH GIÁ, TIN CÔNG NGHỆ & TƯƠNG TÁC
-- ========================================================

-- --------------------------------------------------------
-- 27. BẢNG: danh_gia_san_pham & tra_loi_danh_gia
-- --------------------------------------------------------
DROP TABLE IF EXISTS `danh_gia_san_pham`;
CREATE TABLE `danh_gia_san_pham` (
  `ma_danh_gia` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_san_pham` int NOT NULL,
  `ma_nguoi_dung` int NOT NULL,
  `so_sao` tinyint NOT NULL COMMENT '1 đến 5 sao',
  `tieu_de` varchar(200),
  `binh_luan` text NOT NULL,
  `hinh_anh` JSON COMMENT 'Mảng url ảnh đánh giá thực tế',
  `da_mua_hang` tinyint DEFAULT 1,
  `trang_thai` enum('pending','approved','rejected') DEFAULT 'approved',
  `ngay_danh_gia` datetime DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_dg_sanpham` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma_san_pham`) ON DELETE CASCADE,
  CONSTRAINT `fk_dg_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `danh_gia_san_pham` (`ma_san_pham`, `ma_nguoi_dung`, `so_sao`, `binh_luan`) VALUES
(1, 1, 5, 'Máy cầm rất nhẹ tay nhờ khung Titan, camera zoom 5x chụp nét căng!');

DROP TABLE IF EXISTS `tra_loi_danh_gia`;
CREATE TABLE `tra_loi_danh_gia` (
  `ma_tra_loi` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ma_danh_gia` int NOT NULL,
  `ma_nhan_vien` int,
  `noi_dung` text NOT NULL,
  `ngay_tra_loi` datetime DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_tldg_danhgia` FOREIGN KEY (`ma_danh_gia`) REFERENCES `danh_gia_san_pham` (`ma_danh_gia`) ON DELETE CASCADE,
  CONSTRAINT `fk_tldg_nv` FOREIGN KEY (`ma_nhan_vien`) REFERENCES `nhan_vien` (`ma_nhan_vien`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 28. BẢNG: tin_cong_nghe (Blog / Review sản phẩm)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `tin_cong_nghe`;
CREATE TABLE `tin_cong_nghe` (
  `ma_tin_tuc` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `tieu_de` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL UNIQUE,
  `tom_tat` text,
  `noi_dung` longtext,
  `anh_dai_dien` varchar(500),
  `ma_nhan_vien_dang` int,
  `luot_xem` int DEFAULT 0,
  `chuyen_muc` enum('danh_gia','tin_moi','meo_hay') DEFAULT 'tin_moi',
  `trang_thai` tinyint DEFAULT 1,
  `ngay_dang` datetime DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_tintuc_nv` FOREIGN KEY (`ma_nhan_vien_dang`) REFERENCES `nhan_vien` (`ma_nhan_vien`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `tin_cong_nghe` (`tieu_de`, `slug`, `tom_tat`, `chuyen_muc`) VALUES
('Đánh giá chi tiết iPhone 15 Pro Max sau 6 tháng', 'danh-gia-iphone-15-pro-max', 'Liệu chất liệu Titan và cổng USB-C có thực sự đáng tiền nâng cấp?', 'danh_gia');

-- --------------------------------------------------------
-- 29. BẢNG: du_lieu_tim_kiem (Phân tích nhu cầu tìm kiếm)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `du_lieu_tim_kiem`;
CREATE TABLE `du_lieu_tim_kiem` (
  `ma_tim_kiem` bigint NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `tu_khoa` varchar(255) NOT NULL,
  `ma_nguoi_dung` int DEFAULT NULL,
  `so_ket_qua` int DEFAULT 0,
  `thoi_gian_tim` datetime DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_timkiem_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma_nguoi_dung`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 30. BẢNG: lien_he & cai_dat_he_thong
-- --------------------------------------------------------
DROP TABLE IF EXISTS `lien_he`;
CREATE TABLE `lien_he` (
  `ma_lien_he` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ho_ten` varchar(150) NOT NULL,
  `email` varchar(255) NOT NULL,
  `so_dien_thoai` varchar(20),
  `chu_de` varchar(255),
  `noi_dung` text NOT NULL,
  `trang_thai` enum('chua_doc','da_doc','da_phan_hoi') DEFAULT 'chua_doc',
  `ngay_gui` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `cai_dat_he_thong`;
CREATE TABLE `cai_dat_he_thong` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `setting_key` varchar(100) UNIQUE NOT NULL,
  `setting_value` text,
  `mo_ta` varchar(255),
  `ngay_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `cai_dat_he_thong` (`setting_key`, `setting_value`, `mo_ta`) VALUES
('site_name', 'TechStore - Thế Giới Smartphone Chính Hãng', 'Tên website'),
('hotline', '1800 6868', 'Tổng đài tư vấn miễn phí'),
('email_support', 'support@techstore.vn', 'Email hỗ trợ'),
('free_ship_min_amount', '5000000', 'Giá trị đơn hàng tối thiểu miễn phí vận chuyển');

-- --------------------------------------------------------
-- 31. BẢNG: thong_ke_ngay (Doanh thu & Sản phẩm bán chạy)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `thong_ke_ngay`;
CREATE TABLE `thong_ke_ngay` (
  `ngay` date NOT NULL PRIMARY KEY,
  `tong_don_hang` int DEFAULT 0,
  `tong_doanh_thu` decimal(15,2) DEFAULT 0,
  `tong_san_pham_ban` int DEFAULT 0,
  `san_pham_ban_chay_nhat` int DEFAULT NULL,
  `ngay_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_tk_sanpham` FOREIGN KEY (`san_pham_ban_chay_nhat`) REFERENCES `san_pham` (`ma_san_pham`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = @OLD_FOREIGN_KEY_CHECKS;
