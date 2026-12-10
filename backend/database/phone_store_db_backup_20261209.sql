-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: phone_store_db
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `phone_store_db`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `phone_store_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `phone_store_db`;

--
-- Table structure for table `accessories`
--

DROP TABLE IF EXISTS `accessories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `accessories` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL COMMENT 'Tên phụ kiện',
  `type` varchar(50) NOT NULL COMMENT 'Loại: sac-cap, tai-nghe, op-lung, pin-du-phong...',
  `price` decimal(15,2) NOT NULL COMMENT 'Giá bán hiện tại',
  `old_price` decimal(15,2) DEFAULT 0.00 COMMENT 'Giá gốc trước giảm',
  `image` varchar(255) NOT NULL COMMENT 'Đường dẫn ảnh phụ kiện',
  `description` text DEFAULT NULL COMMENT 'Mô tả phụ kiện',
  `rating` float DEFAULT 5 COMMENT 'Đánh giá trung bình',
  `is_active` tinyint(1) DEFAULT 1 COMMENT 'Trạng thái',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `brand` varchar(100) DEFAULT 'Chính hãng',
  `compatible` varchar(255) DEFAULT 'iPhone, Samsung, Xiaomi, OPPO',
  `stock` int(10) unsigned NOT NULL DEFAULT 30,
  PRIMARY KEY (`id`),
  KEY `idx_accessories_type` (`type`),
  KEY `idx_accessories_price` (`price`)
) ENGINE=InnoDB AUTO_INCREMENT=23 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `accessories`
--

LOCK TABLES `accessories` WRITE;
/*!40000 ALTER TABLE `accessories` DISABLE KEYS */;
INSERT INTO `accessories` VALUES (1,'Tai nghe AirPods Pro 2 MagSafe','headphone',5790000.00,6190000.00,'https://cdn.tgdd.vn/Products/Images/54/289781/airpods-pro-2-magsafe-charge-apple-thumb-600x600.jpg','Chống ồn chủ động gấp 2 lần, âm thanh thích ứng đỉnh cao.',5,1,'2026-10-21 16:41:56','2026-11-18 17:03:52','Apple','Apple (iPhone)',30),(2,'Củ sạc nhanh Type-C 20W Apple','charger',520000.00,0.00,'https://cdn.tgdd.vn/Products/Images/9499/230315/adapter-sac-type-c-20w-dung-cho-apple-tgdd-1-600x600.jpg','Sạc nhanh chuẩn Power Delivery, an toàn cho pin điện thoại.',5,1,'2026-10-21 16:41:56','2026-11-18 17:03:52','Apple','Apple (iPhone)',30),(3,'Tai nghe AirPods Pro 2 MagSafe Type-C','earphone',5790000.00,6190000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/54/371203/airpods-5-thumb-639246071707969993-600x600.jpg','Chống ồn chủ động gấp 2 lần, âm thanh thích ứng đỉnh cao, hộp sạc MagSafe cổng USB-C tiện lợi.',5,1,'2026-11-05 15:14:33','2026-11-18 17:03:52','Apple','Apple (iPhone)',30),(4,'Tai nghe Bluetooth Apple AirPods 4','earphone',3490000.00,3790000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/54/371206/airpods-5-sac-khong-day-thumb-639246111892574554-600x600.jpg','Thiết kế công thái học mới vừa vặn hơn, trang bị chip H2 mạnh mẽ và âm thanh không gian cá nhân hóa.',4.9,1,'2026-11-05 15:14:33','2026-11-18 17:03:52','Apple','Apple (iPhone)',30),(5,'Tai nghe Bluetooth Samsung Galaxy Buds3 Pro','earphone',4990000.00,5490000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/54/344776/tai-nghe-bluetooth-apple-airpods-pro-3-trang-mfhp4-thumb-639177367044323389-600x600.jpg','Âm thanh Hi-Fi 24bit chuẩn phòng thu, chống ồn chủ động ANC thông minh tích hợp Galaxy AI.',4.9,1,'2026-11-05 15:14:34','2026-11-18 17:03:52','Samsung','Samsung',30),(6,'Tai nghe Bluetooth Xiaomi Redmi Buds 5 Pro','earphone',1490000.00,1990000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/54/367787/tai-nghe-bluetooth-chup-tai-sony-wh1000xm6-imei-thumb2-639155817743796718-600x600.jpg','Chứng nhận âm thanh Hi-Res Audio Wireless, khử tiếng ồn chủ động lên tới 52dB và pin 38 giờ.',4.8,1,'2026-11-05 15:14:34','2026-11-18 17:03:52','Xiaomi','Xiaomi',30),(7,'Tai nghe Bluetooth OPPO Enco Air3i','earphone',790000.00,1190000.00,'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?auto=format&fit=crop&w=600&q=80','Thiết kế hộp sạc trong suốt độc đáo, driver Titanium 13.4mm cho âm trầm sống động.',4.7,1,'2026-11-05 15:14:34','2026-11-18 17:03:52','OPPO','OPPO',30),(8,'Củ sạc nhanh Type-C 20W Apple Chính Hãng','charger',520000.00,690000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/9499/367413/sac-nhanh-type-c-pd-gan-30w-xmobile-dc06-thumb-639148811981384928-600x600.jpg','Sạc nhanh chuẩn Power Delivery chính hãng Apple, tương thích hoàn hảo cho iPhone và iPad.',5,1,'2026-11-05 15:14:35','2026-11-18 17:03:52','Apple','Apple (iPhone)',30),(9,'Củ sạc nhanh Samsung 45W Type-C Kèm Cáp','charger',890000.00,1190000.00,'https://cdn.tgdd.vn/Products/Images/9499/325099/bo-adapter-sac-kem-cap-type-c-type-c-pd-45w-samsung-ep-t4511xb-600x600.jpg','Công nghệ sạc siêu nhanh Super Fast Charging 2.0 45W chính hãng Samsung cho dòng Galaxy S/Note/Z.',4.9,1,'2026-11-05 15:14:36','2026-11-18 17:03:52','Samsung','Samsung',30),(10,'Củ sạc nhanh Anker Nano 3 GaN 30W A2147','charger',450000.00,550000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/9499/358688/adapter-sac-4-cong-type-c-pd-qc3-0-gan-100w-ugreen-robot-uno-x688-45515b-thumb-638981095953266709-600x600.jpg','Công nghệ GaN siêu nhỏ gọn, kiểm soát nhiệt độ ActiveShield 2.0 an toàn tuyệt đối.',4.9,1,'2026-11-05 15:14:36','2026-11-18 17:03:52','Anker','Dùng chung (Apple, Samsung, Xiaomi, OPPO, Vivo, Realme)',30),(11,'Củ sạc đa cổng Baseus GaN5 Pro 65W (2 Type-C + 1 USB)','charger',690000.00,890000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/9499/367901/xmobile-cs-65w-aw-kem-cap-day-rut-type-c-va-sac-apple-watch-thumb-639161046979377547-600x600.jpg','Sạc cùng lúc 3 thiết bị (Laptop, Điện thoại, Tai nghe) với công suất 65W mạnh mẽ.',4.8,1,'2026-11-05 15:14:36','2026-11-18 17:03:52','Baseus','Dùng chung (Apple, Samsung, Xiaomi, OPPO, Vivo, Realme)',30),(12,'Cáp sạc Apple Type-C to Type-C Dù 1m Chính Hãng','cable',530000.00,650000.00,'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80','Vỏ bện dù siêu bền chống rối, hỗ trợ sạc nhanh lên tới 60W và truyền dữ liệu ổn định.',5,1,'2026-11-05 15:14:37','2026-11-18 17:03:52','Apple','Apple (iPhone)',30),(13,'Cáp sạc Anker PowerLine III Flow Type-C to Lightning 0.9m','cable',350000.00,450000.00,'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=600&q=80','Chất liệu graphene kết hợp lớp phủ silicone mềm mại, chứng nhận MFi của Apple, chịu uốn gập 25.000 lần.',4.9,1,'2026-11-05 15:14:37','2026-11-18 17:03:52','Anker','Apple (iPhone)',30),(14,'Cáp sạc nhanh Baseus Crystal Shine Type-C to Type-C 100W 1.2m','cable',160000.00,220000.00,'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80','Hỗ trợ dòng điện sạc nhanh PD 100W cho cả điện thoại và MacBook, đầu bọc hợp kim nhôm bền bỉ.',4.8,1,'2026-11-05 15:14:38','2026-11-18 17:03:52','Baseus','Dùng chung (Apple, Samsung, Xiaomi, OPPO, Vivo, Realme)',30),(15,'Pin sạc dự phòng Samsung 10.000mAh Sạc nhanh 25W Type-C','powerbank',690000.00,990000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/57/365424/pin-sac-du-phong-10000mah-type-c-pd-qc-3-0-55w-ugreen-pb727-kem-cap-type-c-thumb-639118142409470588-600x600.jpg','Vỏ ngoài tái chế thân thiện môi trường, 2 cổng Type-C hỗ trợ sạc siêu nhanh 25W hai chiều.',4.9,1,'2026-11-05 15:14:38','2026-11-18 17:03:52','Samsung','Samsung',30),(16,'Pin sạc dự phòng MagSafe Anker 321 MagGo 5.000mAh','powerbank',750000.00,950000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/57/366170/sac-du-phong-5000mah-magnetic-type-c-pd-22-5w-xiaomi-ultrathin-mdy-20-eb-thumb1.-639124585390156468-600x600.jpg','Hít từ tính MagSafe siêu chắc chắn cho iPhone 12/13/14/15/16 series, thiết kế nằm gọn trong lòng bàn tay.',4.8,1,'2026-11-05 15:14:38','2026-11-18 17:03:52','Anker','Apple (iPhone)',30),(17,'Pin sạc dự phòng Xiaomi Redmi 20.000mAh Sạc nhanh 18W','powerbank',490000.00,650000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/57/364794/sac-du-phong-polymer-10000mah-khong-day-type-c-45w-xmobile-jp387-pro-thumb-639138467326469446-600x600.jpg','Dung lượng khủng 20.000mAh sạc được 4-5 lần cho điện thoại, lõi pin Polymer an toàn chống cháy nổ.',4.8,1,'2026-11-05 15:14:39','2026-11-27 02:04:23','Xiaomi','Xiaomi',29),(18,'Ốp lưng MagSafe iPhone 15 Pro Max Nhựa trong Apple Chính Hãng','case',1190000.00,1490000.00,'https://cdn.tgdd.vn/Products/Images/60/371055/op-lung-magnetic-iphone-18-pro-pc-tpu-skinarma-co-nut-camera-control-magma-3%20(1)-600x600.jpg','Chất liệu polycarbonate quang học chống ố vàng, vòng nam châm MagSafe tự động căn chỉnh chuẩn xác.',4.9,1,'2026-11-05 15:14:39','2026-11-18 17:03:52','Apple','Apple (iPhone 15 Pro Max)',30),(19,'Ốp lưng chống sốc Samsung Galaxy S24 Ultra Spigen Ultra Hybrid','case',650000.00,790000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/60/370639/op-lung-magnetic-iphone-18-pro-pc-tpu-jinya-xpro-120926-011134-593-600x600.jpg','Công nghệ đệm khí Air Cushion chống va đập chuẩn quân đội Mỹ, khoe trọn màu sắc nguyên bản của máy.',4.9,1,'2026-11-05 15:14:40','2026-11-18 17:03:52','Spigen','Samsung (Galaxy S24 Ultra)',30),(20,'Ốp lưng MagSafe iPhone 16 Pro Max Silicone Cao Cấp','case',1290000.00,1490000.00,'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/60/369923/op-lung-iphone-18-pro-max-vong-magnetic-xoay-360-co-button-control-jc-pc-tpu-kl5320-ava-060826-065725-173-600x600.jpg','Bề mặt silicone êm ái, lớp lót microfiber bảo vệ máy và hỗ trợ mượt mà nút Điều khiển Camera mới.',5,1,'2026-11-05 15:14:40','2026-11-18 17:03:52','Apple','Apple (iPhone 16 Pro Max)',30),(21,'Miếng dán kính cường lực iPhone 15 Pro Max JCPAL Full Màn Hình','screen-protector',390000.00,490000.00,'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80','Độ cứng 9H chống trầy xước vượt trội, phủ lớp chống bám vân tay và giữ nguyên độ nhạy cảm ứng.',4.8,1,'2026-11-05 15:14:41','2026-11-18 17:03:52','JCPAL','Apple (iPhone 15 Pro Max)',30),(22,'Giá đỡ điện thoại & Tablet hợp kim nhôm xoay 360 độ Ugreen','holder',290000.00,390000.00,'https://images.unsplash.com/photo-1586776977607-310e9c725c37?auto=format&fit=crop&w=600&q=80','Khung hợp kim nhôm nguyên khối chắc chắn, đệm silicone chống trượt, gập gọn tiện lợi mang theo.',4.8,1,'2026-11-05 15:14:41','2026-11-18 17:03:52','Ugreen','Dùng chung (Apple, Samsung, Xiaomi, OPPO, Vivo, Realme)',30);
/*!40000 ALTER TABLE `accessories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cart_items`
--

DROP TABLE IF EXISTS `cart_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cart_items` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `product_id` bigint(20) unsigned NOT NULL,
  `quantity` int(10) unsigned NOT NULL DEFAULT 1,
  `options` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`options`)),
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `cart_items_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `cart_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=47 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cart_items`
--

LOCK TABLES `cart_items` WRITE;
/*!40000 ALTER TABLE `cart_items` DISABLE KEYS */;
INSERT INTO `cart_items` VALUES (37,13,45,1,'{}','2026-11-23 16:04:31','2026-11-23 16:04:31');
/*!40000 ALTER TABLE `cart_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `order_items` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint(20) unsigned NOT NULL COMMENT 'Khóa ngoại tham chiếu đơn hàng',
  `product_id` bigint(20) unsigned DEFAULT NULL COMMENT 'Khóa ngoại tham chiếu sản phẩm',
  `product_name` varchar(255) NOT NULL COMMENT 'Tên sản phẩm tại thời điểm mua',
  `product_image` varchar(255) DEFAULT NULL COMMENT 'Ảnh sản phẩm lưu trữ',
  `price` decimal(15,2) NOT NULL COMMENT 'Giá bán tại thời điểm đặt',
  `quantity` int(10) unsigned NOT NULL DEFAULT 1 COMMENT 'Số lượng đặt mua',
  `subtotal` decimal(15,2) NOT NULL COMMENT 'Thành tiền = price * quantity',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order_id` (`order_id`),
  KEY `idx_order_items_product_id` (`product_id`),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=32 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES (2,2,42,'Realme GT 6 5G 512GB','https://cdn.tgdd.vn/Products/Images/42/319658/realme-c67-xanh-thumb-600x600.jpg',15990000.00,1,15990000.00,'2026-11-06 16:10:43'),(3,3,9,'iPhone 16 Pro Max 256GB','https://cdn.tgdd.vn/Products/Images/42/329149/iphone-16-pro-max-sa-mac-thumb-600x600.jpg',34990000.00,1,34990000.00,'2026-11-12 10:00:37'),(4,4,47,'Realme C65 128GB','https://cdn.tgdd.vn/Products/Images/42/343066/realme-15-5g-hong-thumb.jpg',3690000.00,1,3690000.00,'2026-11-12 10:03:11'),(5,5,9,'iPhone 16 Pro Max 256GB','https://cdn.tgdd.vn/Products/Images/42/329149/iphone-16-pro-max-sa-mac-thumb-600x600.jpg',34990000.00,1,34990000.00,'2026-11-12 10:04:31'),(6,6,15,'Samsung Galaxy S24 Ultra 5G 256GB','https://cdn.tgdd.vn/Products/Images/42/307174/samsung-galaxy-s24-ultra-grey-thumbnew-600x600.jpg',27990000.00,1,27990000.00,'2026-11-12 16:42:09'),(7,7,15,'Samsung Galaxy S24 Ultra 5G 256GB','https://cdn.tgdd.vn/Products/Images/42/307174/samsung-galaxy-s24-ultra-grey-thumbnew-600x600.jpg',27990000.00,1,27990000.00,'2026-11-12 16:44:20'),(8,8,45,'Realme 11 Pro 5G 256GB','http://localhost:5000/uploads/img-1794478036797-503620847.jpg',8990000.00,20,179800000.00,'2026-11-14 07:04:52'),(9,9,45,'Realme 11 Pro 5G 256GB','http://localhost:5000/uploads/img-1794478036797-503620847.jpg',8990000.00,1,8990000.00,'2026-11-14 07:10:41'),(10,10,47,'Realme C65 128GB','https://cdn.tgdd.vn/Products/Images/42/343066/realme-15-5g-hong-thumb.jpg',3690000.00,1,3690000.00,'2026-11-15 15:07:15'),(11,11,47,'Realme C65 128GB','https://cdn.tgdd.vn/Products/Images/42/343066/realme-15-5g-hong-thumb.jpg',3690000.00,1,3690000.00,'2026-11-15 15:08:23'),(12,12,42,'Realme GT 6 5G 512GB','https://cdn.tgdd.vn/Products/Images/42/319658/realme-c67-xanh-thumb-600x600.jpg',15990000.00,1,15990000.00,'2026-11-15 15:08:50'),(13,13,42,'Realme GT 6 5G 512GB','https://cdn.tgdd.vn/Products/Images/42/319658/realme-c67-xanh-thumb-600x600.jpg',15990000.00,2,31980000.00,'2026-11-18 16:03:46'),(14,14,47,'Realme C65 128GB','https://cdn.tgdd.vn/Products/Images/42/343066/realme-15-5g-hong-thumb.jpg',3690000.00,1,3690000.00,'2026-11-18 16:14:37'),(15,15,31,'OPPO Find N3 5G 512GB','https://cdn.tgdd.vn/Products/Images/42/302953/oppo-find-n3-vang-dong-thumb-600x600.jpg',37990000.00,19,721810000.00,'2026-11-18 16:57:06'),(16,16,8,'iPhone 15 Pro Max 256GB','https://cdn.tgdd.vn/Products/Images/42/305658/iphone-15-pro-max-blue-thumbnew-600x600.jpg',29990000.00,1,29990000.00,'2026-11-19 08:01:23'),(17,17,31,'OPPO Find N3 5G 512GB','https://cdn.tgdd.vn/Products/Images/42/302953/oppo-find-n3-vang-dong-thumb-600x600.jpg',37990000.00,1,37990000.00,'2026-11-19 09:34:51'),(18,18,15,'Samsung Galaxy S24 Ultra 5G 256GB','https://cdn.tgdd.vn/Products/Images/42/307174/samsung-galaxy-s24-ultra-grey-thumbnew-600x600.jpg',27990000.00,1,27990000.00,'2026-11-22 15:28:18'),(19,18,9,'iPhone 16 Pro Max 256GB','https://cdn.tgdd.vn/Products/Images/42/329149/iphone-16-pro-max-sa-mac-thumb-600x600.jpg',34990000.00,1,34990000.00,'2026-11-22 15:28:18'),(20,18,40,'Vivo Y100 256GB','https://cdn.tgdd.vn/Products/Images/42/357862/vivo-x300-pro-den-thumb.jpg',6790000.00,1,6790000.00,'2026-11-22 15:28:18'),(21,18,38,'Vivo V30e 5G 256GB','https://cdn.tgdd.vn/Products/Images/42/323567/vivo-v30e-nau-thumb-600x600.jpg',9490000.00,1,9490000.00,'2026-11-22 15:28:18'),(22,19,50,'test','http://localhost:5000/uploads/img-1795743886794-303913180.jpg',50.00,1,50.00,'2026-11-27 01:48:23'),(23,20,50,'test','http://localhost:5000/uploads/img-1795743886794-303913180.jpg',2000.00,1,2000.00,'2026-11-27 01:52:45'),(24,21,36,'Vivo X100 Pro 5G 512GB','https://cdn.tgdd.vn/Products/Images/42/323567/vivo-v30e-nau-thumb-600x600.jpg',24990000.00,1,24990000.00,'2026-11-27 01:59:32'),(25,22,28,'Xiaomi Redmi Note 13 128GB','https://cdn.tgdd.vn/Products/Images/42/309831/xiaomi-redmi-note-13-gold-thumb-600x600.jpg',4390000.00,1,4390000.00,'2026-11-27 02:01:42'),(26,22,43,'Realme 12 Pro+ 5G 512GB','https://cdn.tgdd.vn/Products/Images/42/360344/realme-c85-8gb-128gb-den-thumb.jpg',11990000.00,1,11990000.00,'2026-11-27 02:01:42'),(27,23,36,'Vivo X100 Pro 5G 512GB','https://cdn.tgdd.vn/Products/Images/42/323567/vivo-v30e-nau-thumb-600x600.jpg',24990000.00,1,24990000.00,'2026-11-27 02:03:34'),(28,24,NULL,'Pin sạc dự phòng Xiaomi Redmi 20.000mAh Sạc nhanh 18W','https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/57/364794/sac-du-phong-polymer-10000mah-khong-day-type-c-45w-xmobile-jp387-pro-thumb-639138467326469446-600x600.jpg',490000.00,1,490000.00,'2026-11-27 02:04:23'),(29,25,31,'OPPO Find N3 5G 512GB','https://cdn.tgdd.vn/Products/Images/42/302953/oppo-find-n3-vang-dong-thumb-600x600.jpg',37990000.00,1,37990000.00,'2026-12-01 16:52:43'),(30,26,50,'test','http://localhost:5000/uploads/img-1795743886794-303913180.jpg',2000.00,1,2000.00,'2026-12-01 16:53:47'),(31,27,50,'test','http://localhost:5000/uploads/img-1795743886794-303913180.jpg',2000.00,1,2000.00,'2026-12-01 16:56:39');
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `orders` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `order_code` varchar(50) NOT NULL COMMENT 'Mã đơn hàng hiển thị (VD: DH17290001)',
  `user_id` bigint(20) unsigned DEFAULT NULL COMMENT 'ID tài khoản đặt (NULL nếu khách vãng lai)',
  `customer_name` varchar(100) NOT NULL COMMENT 'Tên người nhận',
  `customer_email` varchar(100) DEFAULT NULL COMMENT 'Email người nhận',
  `customer_phone` varchar(20) NOT NULL COMMENT 'Số điện thoại người nhận',
  `shipping_address` varchar(255) NOT NULL COMMENT 'Địa chỉ giao hàng đầy đủ',
  `payment_method` enum('cod','banking','momo','card','vnpay','zalopay') NOT NULL DEFAULT 'cod',
  `payment_status` enum('unpaid','paid','refunded') NOT NULL DEFAULT 'unpaid' COMMENT 'Trạng thái thanh toán',
  `order_status` enum('pending','processing','shipping','completed','cancelled') NOT NULL DEFAULT 'pending' COMMENT 'Trạng thái đơn hàng',
  `total_amount` decimal(15,2) NOT NULL DEFAULT 0.00 COMMENT 'Tổng tiền hàng trước giảm/phí',
  `shipping_fee` decimal(15,2) NOT NULL DEFAULT 0.00 COMMENT 'Phí giao hàng',
  `discount_amount` decimal(15,2) NOT NULL DEFAULT 0.00 COMMENT 'Số tiền giảm giá / voucher',
  `final_amount` decimal(15,2) NOT NULL DEFAULT 0.00 COMMENT 'Tổng tiền thanh toán cuối cùng',
  `notes` text DEFAULT NULL COMMENT 'Ghi chú đơn hàng của khách',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_code` (`order_code`),
  KEY `idx_orders_user_id` (`user_id`),
  KEY `idx_orders_code` (`order_code`),
  KEY `idx_orders_status` (`order_status`),
  KEY `idx_orders_created_at` (`created_at`),
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES (2,'TGDD8144345242',4,'huy','huy@005gmail.com','0945614725','đường trường chinh,số nhà 129, hvfx, tân bình, TP.HCM','momo','unpaid','completed',15990000.00,0.00,0.00,15990000.00,'','2026-11-06 16:10:43','2026-11-06 16:11:47'),(3,'TGDD7763755313',3,'Huy Trường','truonghuyy2005@gmail.com','0914767372','đường trường chinh,số nhà 129, hvfx, tân bình, TP.HCM','cod','unpaid','completed',34990000.00,0.00,0.00,34990000.00,'','2026-11-12 10:00:37','2026-11-12 10:01:18'),(4,'TGDD7779177117',3,'Huy Trường','truonghuyy2005@gmail.com','0914767372','đường trường chinh,số nhà 129, hvfx, tân bình, TP.HCM','cod','unpaid','completed',3690000.00,0.00,0.00,3690000.00,'','2026-11-12 10:03:11','2026-11-12 10:03:33'),(5,'TGDD7787155435',9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','ứdef, fr, dfr, TP.HCM','cod','unpaid','completed',34990000.00,0.00,0.00,34990000.00,'','2026-11-12 10:04:31','2026-11-12 10:04:42'),(6,'TGDD0172995774',11,'Yuji Yeo','yeoyuji123@gmail.com','0945955314','dsds, xx, ẫ, TP.HCM','cod','unpaid','completed',27990000.00,0.00,0.00,27990000.00,'','2026-11-12 16:42:09','2026-11-12 16:43:20'),(7,'TGDD0186029930',9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','dssdgsd, fdf, dsgdfg, TP.HCM','cod','unpaid','completed',27990000.00,0.00,0.00,27990000.00,'','2026-11-12 16:44:20','2026-11-12 16:44:31'),(8,'TGDD3989249740',9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','ứdef, fr, dfr, TP.HCM','cod','unpaid','completed',179800000.00,0.00,0.00,179800000.00,'','2026-11-14 07:04:52','2026-11-14 07:10:49'),(9,'TGDD4024179838',11,'Yuji Yeo','yeoyuji123@gmail.com','0945955314','dsds, xx, ẫ, TP.HCM','cod','unpaid','completed',8990000.00,0.00,0.00,8990000.00,'','2026-11-14 07:10:41','2026-11-14 07:11:06'),(10,'TGDD5523524949',9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','ứdef, fr, dfr, TP.HCM','cod','unpaid','cancelled',3690000.00,0.00,0.00,3690000.00,'Khách hàng hủy: Đặt nhầm sản phẩm','2026-11-15 15:07:15','2026-11-18 15:45:38'),(11,'TGDD5530315059',9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','ứdef, fdf, dfr, TP.HCM','cod','unpaid','pending',3690000.00,0.00,0.00,3690000.00,'','2026-11-15 15:08:23','2026-11-15 15:08:23'),(12,'TGDD5533046239',9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','ứdef, fdf, dsgdfg, TP.HCM','cod','unpaid','cancelled',15990000.00,0.00,0.00,15990000.00,'Khách hàng hủy: Đặt nhầm sản phẩm','2026-11-15 15:08:50','2026-11-15 15:16:42'),(13,'TGDD1782600565',9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','ứdef, Xã Nhị Trường, Tỉnh Vĩnh Long','cod','unpaid','completed',31980000.00,0.00,0.00,31980000.00,'','2026-11-18 16:03:46','2026-11-18 16:04:04'),(14,'TGDD1847701239',11,'Yuji Yeo','yeoyuji123@gmail.com','0945955314','ấp là ca a, Xã Nhị Trường, Tỉnh Vĩnh Long','momo','unpaid','cancelled',3690000.00,0.00,0.00,3690000.00,'Khách hàng hủy: Đặt nhầm sản phẩm','2026-11-18 16:14:37','2026-11-18 16:19:39'),(15,'TGDD2102676620',9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','ứdef, Xã Nhị Trường, Tỉnh Vĩnh Long','cod','unpaid','completed',721810000.00,0.00,0.00,721810000.00,'','2026-11-18 16:57:06','2026-11-18 17:06:55'),(16,'TGDD7528351276',9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','ứdef, Xã Nhị Trường, Tỉnh Vĩnh Long','momo','paid','completed',29990000.00,0.00,0.00,29990000.00,'Khách hàng xác nhận chuyển khoản QR thành công [MOMO] lúc 15:09:10 19/11/2026','2026-11-19 08:01:23','2026-11-19 08:09:10'),(17,'TGDD8089164939',3,'Huy Trường','truonghuyy2005@gmail.com','0914767372','đường trường chinh,số nhà 129, Xã Nhị Trường, Tỉnh Vĩnh Long','banking','unpaid','cancelled',37990000.00,0.00,0.00,37990000.00,'Khách hàng hủy: Chưa muốn thanh toán lúc này','2026-11-19 09:34:51','2026-11-19 09:35:34'),(18,'TGDD6129830636',12,'trang my','myt97176@gmail.com','0976902128','hh, Phường Bến Thành, Thành phố Hồ Chí Minh','cod','unpaid','completed',79260000.00,0.00,0.00,79260000.00,'','2026-11-22 15:28:18','2026-11-22 15:28:30'),(19,'TGDD4410359876',9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','ứdef, Xã Nhị Trường, Tỉnh Vĩnh Long','momo','unpaid','cancelled',50.00,0.00,0.00,50.00,'Hệ thống tự động hủy đơn do quá hạn thanh toán QR (15 phút)','2026-11-27 01:48:23','2026-11-27 02:03:33'),(20,'TGDD4436531895',9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','ứdef, Xã Nhị Trường, Tỉnh Vĩnh Long','momo','unpaid','cancelled',2000.00,0.00,0.00,2000.00,'Khách hàng hủy: Chưa muốn thanh toán lúc này','2026-11-27 01:52:45','2026-11-27 01:55:05'),(21,'TGDD4477261119',11,'Yuji Yeo','yeoyuji123@gmail.com','0945955314','ấp là ca a, Xã Nhị Trường, Tỉnh Vĩnh Long','cod','unpaid','completed',24990000.00,0.00,0.00,24990000.00,'','2026-11-27 01:59:32','2026-11-27 02:02:01'),(22,'TGDD4490291676',11,'Yuji Yeo','yeoyuji123@gmail.com','0945955314','ấp là ca a, Xã Nhị Trường, Tỉnh Vĩnh Long','cod','unpaid','completed',16380000.00,0.00,0.00,16380000.00,'','2026-11-27 02:01:42','2026-11-27 02:01:58'),(23,'TGDD4501441599',12,'trang my','myt97176@gmail.com','0976902128','hh, Phường Bến Thành, Thành phố Hồ Chí Minh','cod','unpaid','completed',24990000.00,0.00,0.00,24990000.00,'','2026-11-27 02:03:34','2026-11-27 02:03:45'),(24,'TGDD4506381775',12,'trang my','myt97176@gmail.com','0976902128','hh, Phường Bến Thành, Thành phố Hồ Chí Minh','cod','unpaid','completed',490000.00,0.00,0.00,490000.00,'','2026-11-27 02:04:23','2026-11-27 02:04:36'),(25,'TGDD4396337454',3,'Huy Trường','truonghuyy2005@gmail.com','0914767372','đường trường chinh,số nhà 129, Xã Nhị Trường, Tỉnh Vĩnh Long','momo','unpaid','cancelled',37990000.00,0.00,0.00,37990000.00,'Khách hàng hủy: Chưa muốn thanh toán lúc này','2026-12-01 16:52:43','2026-12-01 16:55:43'),(26,'TGDD4402773130',3,'Huy Trường','truonghuyy2005@gmail.com','0914767372','đường trường chinh,số nhà 129, Xã Nhị Trường, Tỉnh Vĩnh Long','banking','paid','processing',2000.00,0.00,0.00,2000.00,'Khách hàng xác nhận chuyển khoản QR (Mô phỏng) [BANKING] lúc 23:55:20 1/12/2026','2026-12-01 16:53:47','2026-12-01 16:55:20'),(27,'TGDD4419905826',3,'Huy Trường','truonghuyy2005@gmail.com','0914767372','đường trường chinh,số nhà 129, Xã Nhị Trường, Tỉnh Vĩnh Long','banking','paid','processing',2000.00,0.00,0.00,2000.00,'Khách hàng xác nhận chuyển khoản QR (Mô phỏng) [BANKING] lúc 23:57:13 1/12/2026','2026-12-01 16:56:39','2026-12-01 16:57:13');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `products` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL COMMENT 'Tên sản phẩm điện thoại',
  `brand` varchar(50) NOT NULL COMMENT 'Hãng sản xuất: Apple, Samsung, Xiaomi, OPPO...',
  `price` decimal(15,2) NOT NULL COMMENT 'Giá bán hiện tại',
  `old_price` decimal(15,2) DEFAULT 0.00 COMMENT 'Giá gốc trước giảm',
  `discount` int(11) DEFAULT 0 COMMENT '% Giảm giá',
  `image` varchar(255) NOT NULL COMMENT 'Đường dẫn ảnh đại diện sản phẩm',
  `category` varchar(50) DEFAULT 'phone' COMMENT 'Loại sản phẩm',
  `ram` int(11) DEFAULT NULL COMMENT 'Dung lượng RAM (GB)',
  `storage` int(11) DEFAULT NULL COMMENT 'Bộ nhớ trong (GB)',
  `rating` float DEFAULT 5 COMMENT 'Điểm đánh giá trung bình 1-5 sao',
  `hot` tinyint(1) DEFAULT 0 COMMENT 'Sản phẩm nổi bật (1: có, 0: không)',
  `best_selling` tinyint(1) DEFAULT 0 COMMENT 'Sản phẩm bán chạy',
  `view_count` int(10) unsigned DEFAULT 0 COMMENT 'Tổng lượt xem sản phẩm',
  `specs` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'Thông số kỹ thuật chi tiết dạng JSON' CHECK (json_valid(`specs`)),
  `description` text DEFAULT NULL COMMENT 'Bài viết mô tả sản phẩm',
  `is_active` tinyint(1) DEFAULT 1 COMMENT 'Trạng thái kinh doanh (1: active, 0: inactive)',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `stock` int(10) unsigned NOT NULL DEFAULT 20,
  `total_stock` int(10) unsigned NOT NULL DEFAULT 30,
  PRIMARY KEY (`id`),
  KEY `idx_products_brand` (`brand`),
  KEY `idx_products_price` (`price`),
  KEY `idx_products_hot` (`hot`),
  KEY `idx_products_best_selling` (`best_selling`)
) ENGINE=InnoDB AUTO_INCREMENT=51 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (5,'iPhone 18 Pro Max 256GB','Apple',41990000.00,43990000.00,5,'https://cdn.tgdd.vn/Products/Images/42/329149/iphone-16-pro-max-sa-mac-thumb-600x600.jpg','phone',8,128,5,0,0,0,'{\"Màn hình\":\"6.7\\\", AMOLED\",\"Camera sau\":\"50MP\",\"Camera trước\":\"12MP\",\"CPU\":\"Chip xử lý hiệu năng cao\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"5000mAh\"}','Siêu phẩm đầu bảng của Apple trang bị màn hình Super Retina XDR 6.9 inch 120Hz, kính Ceramic Shield 2 siêu bền, chip A20 Pro và cụm 3 camera 48MP Fusion thu phóng quang học 8x',1,'2026-11-04 15:40:58','2026-11-12 08:45:19',20,30),(7,'iPhone Duo 256GB','Apple',64990000.00,67990000.00,4,'https://cdn.tgdd.vn/Products/Images/42/305658/iphone-15-pro-max-blue-thumbnew-600x600.jpg','phone',12,256,5,0,0,0,'{\"Màn hình\":\"7.6\\\" & 5.4\\\", Super Retina XDR\",\"Camera sau\":\"48MP, 48MP, 12MP\",\"Camera trước\":\"12MP\",\"CPU\":\"Apple A20 Pro\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"5000mAh, 35W\"}','Dòng iPhone màn hình gập đột phá mở rộng không gian hiển thị 7.6 inch kết hợp màn hình phụ 5.4 inch, trang bị chip A20 Pro và viên pin 5000mAh đa nhiệm đỉnh cao',1,'2026-11-04 15:55:15','2026-11-12 08:45:19',20,30),(8,'iPhone 15 Pro Max 256GB','Apple',29990000.00,34990000.00,14,'https://cdn.tgdd.vn/Products/Images/42/305658/iphone-15-pro-max-blue-thumbnew-600x600.jpg','phone',8,256,5,1,1,0,'{\"Màn hình\":\"6.7\\\", Super Retina XDR OLED\",\"Camera sau\":\"48MP, 12MP, 12MP\",\"Camera trước\":\"12MP\",\"CPU\":\"Apple A17 Pro\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"4422mAh, 20W\"}','iPhone 15 Pro Max mang đến thiết kế khung viền từ titan chuẩn hàng không vũ trụ, cực nhẹ và bền bỉ, chip A17 Pro đỉnh cao.',1,'2026-11-05 15:14:13','2026-11-19 08:01:23',19,30),(9,'iPhone 16 Pro Max 256GB','Apple',34990000.00,36990000.00,5,'https://cdn.tgdd.vn/Products/Images/42/329149/iphone-16-pro-max-sa-mac-thumb-600x600.jpg','phone',8,256,5,1,1,0,'{\"Màn hình\":\"6.9\\\", Super Retina XDR OLED 120Hz\",\"Camera sau\":\"48MP, 48MP, 12MP Zoom 5x\",\"Camera trước\":\"12MP\",\"CPU\":\"Apple A18 Pro\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"4685mAh, 25W MagSafe\"}','Siêu phẩm iPhone 16 Pro Max với màn hình 6.9 inch lớn nhất lịch sử, nút Điều khiển Camera thông minh và chip A18 Pro vượt trội.',1,'2026-11-05 15:14:13','2026-11-22 15:28:18',17,30),(10,'iPhone 16 Pro 128GB','Apple',28990000.00,30990000.00,6,'https://cdn.tgdd.vn/Products/Images/42/305658/iphone-15-pro-max-blue-thumbnew-600x600.jpg','phone',8,128,4.9,1,0,0,'{\"Màn hình\":\"6.3\\\", Super Retina XDR OLED 120Hz\",\"Camera sau\":\"48MP, 48MP, 12MP Zoom 5x\",\"Camera trước\":\"12MP\",\"CPU\":\"Apple A18 Pro\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"3582mAh, 25W\"}','Thiết kế nhỏ gọn sang trọng với khung viền Titan cấp 5, camera tele 5x quang học và quay video 4K 120fps Dolby Vision.',1,'2026-11-05 15:14:13','2026-11-05 15:14:13',20,30),(11,'iPhone 16 128GB','Apple',22990000.00,24990000.00,8,'https://cdn.tgdd.vn/Products/Images/42/329135/iphone-16-blue-600x600.png','phone',8,128,4.9,1,1,0,'{\"Màn hình\":\"6.1\\\", Super Retina XDR OLED\",\"Camera sau\":\"48MP Fusion, 12MP Ultra Wide\",\"Camera trước\":\"12MP\",\"CPU\":\"Apple A18\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"3561mAh, 20W\"}','iPhone 16 thế hệ mới trang bị chip A18 mạnh mẽ, nút Tác vụ Action Button và nút Điều khiển Camera tiện lợi.',1,'2026-11-05 15:14:13','2026-11-05 15:14:13',20,30),(12,'iPhone 15 128GB','Apple',19690000.00,22990000.00,14,'https://cdn.tgdd.vn/Products/Images/42/281570/iphone-15-hong-thumb-1-600x600.jpg','phone',6,128,4.9,0,1,0,'{\"Màn hình\":\"6.1\\\", Super Retina XDR OLED (Dynamic Island)\",\"Camera sau\":\"48MP, 12MP\",\"Camera trước\":\"12MP\",\"CPU\":\"Apple A16 Bionic\",\"RAM\":\"6GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"3349mAh, 20W USB-C\"}','iPhone 15 sở hữu màn hình Dynamic Island hiện đại, mặt lưng kính pha màu nhám sang trọng và camera chính 48MP.',1,'2026-11-05 15:14:14','2026-11-05 15:14:14',20,30),(13,'iPhone 14 128GB','Apple',16490000.00,19990000.00,18,'https://cdn.tgdd.vn/Products/Images/42/240259/iPhone-14-thumb-tim-1-600x600.jpg','phone',6,128,4.8,0,1,0,'{\"Màn hình\":\"6.1\\\", Super Retina XDR OLED\",\"Camera sau\":\"12MP, 12MP\",\"Camera trước\":\"12MP\",\"CPU\":\"Apple A15 Bionic\",\"RAM\":\"6GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"3279mAh, 20W\"}','Hiệu năng bền bỉ cùng chip A15 Bionic 5 nhân GPU, camera chụp thiếu sáng ấn tượng và thời lượng pin cả ngày dài.',1,'2026-11-05 15:14:14','2026-11-05 15:14:14',20,30),(14,'iPhone 13 128GB','Apple',13690000.00,15990000.00,14,'https://cdn.tgdd.vn/Products/Images/42/223602/iphone-13-pink-2-600x600.jpg','phone',4,128,4.9,1,1,0,'{\"Màn hình\":\"6.1\\\", Super Retina XDR OLED\",\"Camera sau\":\"12MP, 12MP\",\"Camera trước\":\"12MP\",\"CPU\":\"Apple A15 Bionic\",\"RAM\":\"4GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"3240mAh, 20W\"}','Lựa chọn iPhone quốc dân tầm giá trên 13 triệu với thiết kế cụm camera chéo đặc trưng, màn hình OLED rực rỡ.',1,'2026-11-05 15:14:14','2026-11-05 15:14:14',20,30),(15,'Samsung Galaxy S24 Ultra 5G 256GB','Samsung',27990000.00,31990000.00,12,'https://cdn.tgdd.vn/Products/Images/42/307174/samsung-galaxy-s24-ultra-grey-thumbnew-600x600.jpg','phone',12,256,5,1,1,0,'{\"Màn hình\":\"6.8\\\", Dynamic AMOLED 2X\",\"Camera sau\":\"200MP, 50MP, 12MP, 10MP\",\"Camera trước\":\"12MP\",\"CPU\":\"Snapdragon 8 Gen 3 for Galaxy\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"5000mAh, 45W\"}','Quyền năng Galaxy AI đỉnh cao trên Galaxy S24 Ultra, bút S-Pen quyền lực, camera zoom 100x sắc nét.',1,'2026-11-05 15:14:14','2026-11-22 15:28:18',17,30),(16,'Samsung Galaxy Z Fold6 5G 256GB','Samsung',39990000.00,43990000.00,9,'https://cdn.tgdd.vn/Products/Images/42/320721/samsung-galaxy-z-fold6-xam-thumbn-600x600.jpg','phone',12,256,5,1,0,0,'{\"Màn hình\":\"Chính 7.6\\\" & Phụ 6.3\\\", Dynamic AMOLED 2X 120Hz\",\"Camera sau\":\"50MP, 12MP, 10MP\",\"Camera trước\":\"10MP & 4MP ẩn dưới màn hình\",\"CPU\":\"Snapdragon 8 Gen 3 for Galaxy\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"4400mAh, 25W\"}','Tuyệt tác điện thoại gập mỏng nhẹ nhất của Samsung, tích hợp trọn bộ công cụ Galaxy AI hỗ trợ đa nhiệm đỉnh cao.',1,'2026-11-05 15:14:14','2026-11-05 15:14:14',20,30),(17,'Samsung Galaxy Z Flip6 5G 256GB','Samsung',24990000.00,28990000.00,14,'https://cdn.tgdd.vn/Products/Images/42/320722/samsung-galaxy-z-flip6-xanh-thumbn-600x600.jpg','phone',12,256,4.9,1,1,0,'{\"Màn hình\":\"Chính 6.7\\\" & Phụ 3.4\\\", Dynamic AMOLED 2X\",\"Camera sau\":\"50MP, 12MP\",\"Camera trước\":\"10MP\",\"CPU\":\"Snapdragon 8 Gen 3 for Galaxy\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"4000mAh, 25W\"}','Thiết kế gập vỏ sò nhỏ gọn cá tính, nâng cấp camera chính 50MP và dung lượng pin 4000mAh bền bỉ.',1,'2026-11-05 15:14:14','2026-11-05 15:14:14',20,30),(18,'Samsung Galaxy S24+ 5G 256GB','Samsung',21990000.00,26990000.00,19,'https://cdn.tgdd.vn/Products/Images/42/307172/samsung-galaxy-s24-plus-violet-thumbnew-600x600.jpg','phone',12,256,4.8,0,1,0,'{\"Màn hình\":\"6.7\\\", Dynamic AMOLED 2X QHD+ 120Hz\",\"Camera sau\":\"50MP, 12MP, 10MP\",\"Camera trước\":\"12MP\",\"CPU\":\"Exynos 2400\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"4900mAh, 45W\"}','Màn hình QHD+ siêu nét cùng tính năng Khoanh tròn để tìm kiếm, Phiên dịch trực tiếp Galaxy AI.',1,'2026-11-05 15:14:14','2026-11-05 15:14:14',20,30),(19,'Samsung Galaxy S23 FE 5G 128GB','Samsung',11890000.00,14890000.00,20,'https://cdn.tgdd.vn/Products/Images/42/306994/samsung-galaxy-s23-fe-mint-thumbnew-600x600.jpg','phone',8,128,4.7,0,1,0,'{\"Màn hình\":\"6.4\\\", Dynamic AMOLED 2X 120Hz\",\"Camera sau\":\"50MP, 12MP, 8MP Zoom 3x\",\"Camera trước\":\"10MP\",\"CPU\":\"Exynos 2200 8 nhân\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"4500mAh, 25W\"}','Trải nghiệm nhiếp ảnh mắt thần bóng đêm và tính năng Galaxy AI cao cấp trong tầm giá hơn 11 triệu đồng.',1,'2026-11-05 15:14:14','2026-11-05 15:14:14',20,30),(20,'Samsung Galaxy A55 5G 256GB','Samsung',9690000.00,10990000.00,12,'https://cdn.tgdd.vn/Products/Images/42/322096/samsung-galaxy-a55-5g-xanh-thumb-1-600x600.jpg','phone',8,256,4.8,1,1,0,'{\"Màn hình\":\"6.6\\\", Super AMOLED 120Hz\",\"Camera sau\":\"50MP OIS, 12MP, 5MP\",\"Camera trước\":\"32MP\",\"CPU\":\"Exynos 1480 8 nhân\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"5000mAh, 25W\"}','Khung viền kim loại sang trọng, mặt lưng kính Gorilla Glass Victus+ và kháng nước IP67 bền bỉ.',1,'2026-11-05 15:14:16','2026-11-05 15:14:16',20,30),(21,'Samsung Galaxy A35 5G 128GB','Samsung',7490000.00,8290000.00,10,'https://cdn.tgdd.vn/Products/Images/42/307174/samsung-galaxy-s24-ultra-grey-thumbnew-600x600.jpg','phone',8,128,4.7,0,1,1,'{\"Màn hình\":\"6.6\\\", Super AMOLED 120Hz\",\"Camera sau\":\"50MP OIS, 8MP, 5MP\",\"Camera trước\":\"13MP\",\"CPU\":\"Exynos 1380 8 nhân\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"5000mAh, 25W\"}','Màn hình Super AMOLED 120Hz mượt mà, camera chống rung quang học OIS sắc nét trong phân khúc tầm trung.',1,'2026-11-05 15:14:16','2026-11-09 07:02:54',20,30),(22,'Samsung Galaxy A15 128GB','Samsung',4490000.00,4990000.00,10,'https://cdn.tgdd.vn/Products/Images/42/307174/samsung-galaxy-s24-ultra-grey-thumbnew-600x600.jpg','phone',8,128,4.8,0,1,0,'{\"Màn hình\":\"6.5\\\", Super AMOLED 90Hz\",\"Camera sau\":\"50MP, 5MP, 2MP\",\"Camera trước\":\"13MP\",\"CPU\":\"MediaTek Helio G99\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"5000mAh, 25W\"}','Điện thoại Samsung giá dưới 5 triệu nổi bật với màn hình Super AMOLED sống động, RAM 8GB đa nhiệm ổn định.',1,'2026-11-05 15:14:17','2026-11-05 15:14:17',20,30),(23,'Xiaomi 14 Ultra 5G 512GB','Xiaomi',25990000.00,29990000.00,13,'https://cdn.tgdd.vn/Products/Images/42/298538/xiaomi-14-green-thumbnew-600x600.jpg','phone',16,512,5,1,0,0,'{\"Màn hình\":\"6.73\\\", AMOLED 2K+\",\"Camera sau\":\"4 camera Leica 50MP\",\"Camera trước\":\"32MP\",\"CPU\":\"Snapdragon 8 Gen 3\",\"RAM\":\"16GB\",\"Bộ nhớ trong\":\"512GB\",\"Pin\":\"5000mAh, 90W\"}','Ống kính quang học Leica thế hệ mới mang lại chất ảnh điện ảnh tuyệt hảo trên Xiaomi 14 Ultra.',1,'2026-11-05 15:14:17','2026-11-05 15:19:57',20,30),(24,'Xiaomi 14 5G 256GB','Xiaomi',19990000.00,22990000.00,13,'https://cdn.tgdd.vn/Products/Images/42/298538/xiaomi-14-green-thumbnew-600x600.jpg','phone',12,256,4.9,1,1,0,'{\"Màn hình\":\"6.36\\\", LTPO AMOLED 1.5K 120Hz\",\"Camera sau\":\"3 camera Leica 50MP\",\"Camera trước\":\"32MP\",\"CPU\":\"Snapdragon 8 Gen 3\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"4610mAh, 90W\"}','Flagship nhỏ gọn mạnh mẽ với viền màn hình siêu mỏng, ống kính Leica Summilux và sạc siêu tốc 90W.',1,'2026-11-05 15:14:18','2026-11-05 15:14:18',20,30),(25,'Xiaomi 14T Pro 5G 512GB','Xiaomi',16990000.00,18990000.00,11,'https://cdn.tgdd.vn/Products/Images/42/367002/xiaomi-17t-5g-tim-thumb.jpg','phone',12,512,4.9,1,1,0,'{\"Màn hình\":\"6.67\\\", AMOLED 1.5K 144Hz\",\"Camera sau\":\"Leica 50MP, 50MP, 12MP\",\"Camera trước\":\"32MP\",\"CPU\":\"MediaTek Dimensity 9300+\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"512GB\",\"Pin\":\"5000mAh, 120W HyperCharge\"}','Hiệu năng Dimensity 9300+ cực đỉnh kết hợp màn hình 144Hz và hệ thống camera Leica chuyên nghiệp.',1,'2026-11-05 15:14:18','2026-11-05 15:19:57',20,30),(26,'Xiaomi 13T 5G 256GB','Xiaomi',10990000.00,12990000.00,15,'https://cdn.tgdd.vn/Products/Images/42/361269/xiaomi-17-den-thumb.jpg','phone',12,256,4.8,0,1,0,'{\"Màn hình\":\"6.67\\\", AMOLED 1.5K 144Hz\",\"Camera sau\":\"50MP, 50MP, 12MP Leica\",\"Camera trước\":\"20MP\",\"CPU\":\"MediaTek Dimensity 8200-Ultra\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"5000mAh, 67W\"}','Màn hình 144Hz siêu mượt, chuẩn kháng nước IP68 và bộ lọc màu Leica độc quyền trong phân khúc 10 triệu.',1,'2026-11-05 15:14:19','2026-11-05 15:19:57',20,30),(27,'Xiaomi Redmi Note 13 Pro+ 5G 256GB','Xiaomi',9490000.00,10990000.00,14,'https://cdn.tgdd.vn/Products/Images/42/360312/xiaomi-redmi-note-15-pro-5g-8gb-256gb-den-thumb.jpg','phone',8,256,4.8,1,1,0,'{\"Màn hình\":\"6.67\\\", AMOLED 1.5K 120Hz cong tràn viền\",\"Camera sau\":\"200MP OIS, 8MP, 2MP\",\"Camera trước\":\"16MP\",\"CPU\":\"MediaTek Dimensity 7200-Ultra\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"5000mAh, 120W\"}','Màn hình cong 1.5K cao cấp, camera siêu phân giải 200MP và sạc đầy 100% pin chỉ trong 19 phút với củ sạc 120W.',1,'2026-11-05 15:14:20','2026-11-05 15:19:57',20,30),(28,'Xiaomi Redmi Note 13 128GB','Xiaomi',4390000.00,4890000.00,10,'https://cdn.tgdd.vn/Products/Images/42/309831/xiaomi-redmi-note-13-gold-thumb-600x600.jpg','phone',6,128,4.8,0,1,0,'{\"Màn hình\":\"6.67\\\", AMOLED 120Hz\",\"Camera sau\":\"108MP, 8MP, 2MP\",\"Camera trước\":\"16MP\",\"CPU\":\"Snapdragon 685 8 nhân\",\"RAM\":\"6GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"5000mAh, 33W\"}','Ông vua phân khúc dưới 5 triệu với màn hình AMOLED viền mỏng 120Hz, camera 108MP và sạc nhanh 33W.',1,'2026-11-05 15:14:20','2026-11-27 02:01:42',19,30),(29,'Xiaomi Redmi 13 128GB','Xiaomi',3890000.00,4290000.00,9,'https://cdn.tgdd.vn/Products/Images/42/360309/xiaomi-redmi-note-15-pro-plus-5g-12gb-256gb-xanh-thumb.jpg','phone',6,128,4.7,0,0,0,'{\"Màn hình\":\"6.79\\\", IPS LCD 90Hz FHD+\",\"Camera sau\":\"108MP, 2MP\",\"Camera trước\":\"13MP\",\"CPU\":\"MediaTek Helio G91 Ultra\",\"RAM\":\"6GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"5030mAh, 33W\"}','Mặt lưng kính sang trọng, màn hình lớn 6.79 inch FHD+ và camera 108MP sắc nét cho học sinh, sinh viên.',1,'2026-11-05 15:14:21','2026-11-05 15:19:57',20,30),(30,'OPPO Find N3 Flip 5G','OPPO',18990000.00,22990000.00,17,'https://cdn.tgdd.vn/Products/Images/42/302953/oppo-find-n3-vang-dong-thumb-600x600.jpg','phone',12,256,4.8,0,1,0,'{\"Màn hình\":\"Chính 6.8\\\" & Phụ 3.26\\\", AMOLED\",\"Camera sau\":\"50MP, 48MP, 32MP\",\"Camera trước\":\"32MP\",\"CPU\":\"MediaTek Dimensity 9200 5G\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"4300mAh, 44W\"}','Điện thoại gập thời thượng, màn hình ngoài lớn đa năng, camera Hasselblad chuyên nghiệp.',1,'2026-11-05 15:14:21','2026-11-05 15:19:57',20,30),(31,'OPPO Find N3 5G 512GB','OPPO',37990000.00,44990000.00,16,'https://cdn.tgdd.vn/Products/Images/42/302953/oppo-find-n3-vang-dong-thumb-600x600.jpg','phone',16,512,5,1,0,1,'{\"Màn hình\":\"Chính 7.82\\\" & Phụ 6.31\\\", AMOLED 120Hz\",\"Camera sau\":\"48MP, 64MP Tele 3x, 48MP Hasselblad\",\"Camera trước\":\"20MP & 32MP\",\"CPU\":\"Snapdragon 8 Gen 2\",\"RAM\":\"16GB\",\"Bộ nhớ trong\":\"512GB\",\"Pin\":\"4805mAh, 67W SuperVOOC\"}','Đỉnh cao smartphone màn hình gập với nếp gấp tàng hình, cụm camera Hasselblad chất lượng ngang flagship truyền thống.',1,'2026-11-05 15:14:22','2026-12-01 16:55:43',20,30),(32,'OPPO Reno12 Pro 5G 512GB','OPPO',16990000.00,18990000.00,11,'https://cdn.tgdd.vn/Products/Images/42/364791/oppo-find-x9-ultra-cam-thumb-1.jpg','phone',12,512,4.9,1,0,0,'{\"Màn hình\":\"6.7\\\", AMOLED 120Hz cong 4 cạnh\",\"Camera sau\":\"50MP OIS, 50MP Tele 2x, 8MP\",\"Camera trước\":\"50MP AF\",\"CPU\":\"MediaTek Dimensity 7300-Energy 5G\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"512GB\",\"Pin\":\"5000mAh, 80W SuperVOOC\"}','Chuyên gia chân dung AI thế hệ mới với tính năng Xóa vật thể AI, Tách nền thông minh và sạc siêu nhanh 80W.',1,'2026-11-05 15:14:22','2026-11-05 15:19:57',20,30),(33,'OPPO Reno12 5G 256GB','OPPO',11990000.00,12990000.00,8,'https://cdn.tgdd.vn/Products/Images/42/365402/oppo-find-x9s-cam-thumb-1.jpg','phone',12,256,4.8,1,1,0,'{\"Màn hình\":\"6.7\\\", AMOLED 120Hz\",\"Camera sau\":\"50MP OIS, 8MP, 2MP\",\"Camera trước\":\"32MP\",\"CPU\":\"MediaTek Dimensity 7300-Energy 5G\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"5000mAh, 80W SuperVOOC\"}','Thiết kế dòng chảy bạc độc đáo, kháng va đập bền bỉ cùng bộ công cụ nhiếp ảnh OPPO AI thông minh.',1,'2026-11-05 15:14:23','2026-11-05 15:19:57',20,30),(34,'OPPO Reno11 F 5G 256GB','OPPO',8490000.00,8990000.00,6,'https://cdn.tgdd.vn/Products/Images/42/321895/oppo-reno11-f-purple-thumb-600x600.jpg','phone',8,256,4.8,0,1,0,'{\"Màn hình\":\"6.7\\\", AMOLED 120Hz\",\"Camera sau\":\"64MP, 8MP, 2MP\",\"Camera trước\":\"32MP\",\"CPU\":\"MediaTek Dimensity 7050 5G\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"5000mAh, 67W SuperVOOC\"}','Mặt lưng vân kim tuyến lấp lánh, chuẩn kháng nước IP65 và sạc nhanh 67W nạp đầy năng lượng tức thì.',1,'2026-11-05 15:14:23','2026-11-05 15:14:23',20,30),(35,'OPPO A38 128GB','OPPO',3990000.00,4490000.00,11,'https://cdn.tgdd.vn/Products/Images/42/361191/oppo-a6t-tim-thumb.jpg','phone',6,128,4.7,0,1,0,'{\"Màn hình\":\"6.56\\\", IPS LCD 90Hz\",\"Camera sau\":\"50MP, 2MP\",\"Camera trước\":\"5MP\",\"CPU\":\"MediaTek Helio G85\",\"RAM\":\"6GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"5000mAh, 33W SuperVOOC\"}','Mẫu smartphone phổ thông bền bỉ với sạc nhanh SuperVOOC 33W, pin lớn 5000mAh và camera AI 50MP.',1,'2026-11-05 15:14:23','2026-11-05 15:19:57',20,30),(36,'Vivo X100 Pro 5G 512GB','Vivo',24990000.00,27990000.00,11,'https://cdn.tgdd.vn/Products/Images/42/323567/vivo-v30e-nau-thumb-600x600.jpg','phone',16,512,5,1,0,0,'{\"Màn hình\":\"6.78\\\", LTPO AMOLED 120Hz 3000 nits\",\"Camera sau\":\"Bộ 3 camera ZEISS 50MP cảm biến 1 inch\",\"Camera trước\":\"32MP\",\"CPU\":\"MediaTek Dimensity 9300\",\"RAM\":\"16GB\",\"Bộ nhớ trong\":\"512GB\",\"Pin\":\"5400mAh, 100W\"}','Đỉnh cao nhiếp ảnh di động với ống kính tele APO ZEISS 50MP, cảm biến 1 inch và viên pin BlueVolt 5400mAh.',1,'2026-11-05 15:14:24','2026-11-27 02:03:34',18,30),(37,'Vivo V30 5G 512GB','Vivo',13990000.00,14990000.00,7,'https://cdn.tgdd.vn/Products/Images/42/363408/vivo-x300-ultra-xanh-thumb-1.jpg','phone',12,512,4.9,1,1,0,'{\"Màn hình\":\"6.78\\\", AMOLED 1.5K 120Hz\",\"Camera sau\":\"50MP OIS, 50MP Góc rộng (Vòng sáng Aura 3.0)\",\"Camera trước\":\"50MP AF\",\"CPU\":\"Snapdragon 7 Gen 3\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"512GB\",\"Pin\":\"5000mAh, 80W\"}','Vòng sáng Aura 3.0 chụp chân dung ban đêm lung linh, thiết kế mỏng nhẹ ôm tay nhưng mang viên pin 5000mAh.',1,'2026-11-05 15:14:24','2026-11-05 15:19:57',20,30),(38,'Vivo V30e 5G 256GB','Vivo',9490000.00,10490000.00,10,'https://cdn.tgdd.vn/Products/Images/42/323567/vivo-v30e-nau-thumb-600x600.jpg','phone',12,256,4.8,0,1,0,'{\"Màn hình\":\"6.78\\\", AMOLED 120Hz cong 3D\",\"Camera sau\":\"50MP Sony IMX882, 8MP\",\"Camera trước\":\"32MP\",\"CPU\":\"Snapdragon 6 Gen 1\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"5500mAh, 44W\"}','Cảm biến Sony IMX882 chụp chân dung sắc nét, viên pin khủng 5500mAh mỏng nhất phân khúc.',1,'2026-11-05 15:14:24','2026-11-22 15:28:18',19,30),(39,'Vivo V29e 5G 256GB','Vivo',7990000.00,8990000.00,11,'https://cdn.tgdd.vn/Products/Images/42/357576/vivo-v60-lite-blue-thumbai.jpg','phone',8,256,4.8,0,0,1,'{\"Màn hình\":\"6.67\\\", AMOLED 120Hz\",\"Camera sau\":\"64MP OIS, 8MP\",\"Camera trước\":\"50MP AF\",\"CPU\":\"Snapdragon 695 5G\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"4800mAh, 44W\"}','Camera selfie 50MP lấy nét tự động theo mắt cùng vòng sáng Aura đổi màu thông minh.',1,'2026-11-05 15:14:25','2026-11-27 01:51:20',20,30),(40,'Vivo Y100 256GB','Vivo',6790000.00,7690000.00,12,'https://cdn.tgdd.vn/Products/Images/42/357862/vivo-x300-pro-den-thumb.jpg','phone',8,256,4.7,0,1,0,'{\"Màn hình\":\"6.67\\\", AMOLED 120Hz\",\"Camera sau\":\"50MP, 2MP\",\"Camera trước\":\"8MP\",\"CPU\":\"Snapdragon 685 8 nhân\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"5000mAh, 80W\"}','Nổi bật với công nghệ sạc siêu tốc 80W, loa kép âm lượng lớn và màn hình AMOLED 120Hz rực rỡ.',1,'2026-11-05 15:14:27','2026-11-22 15:28:18',19,30),(41,'Vivo Y18 128GB','Vivo',3690000.00,4290000.00,14,'https://cdn.tgdd.vn/Products/Images/42/339180/vivo-y39-5g-xanh-thumb.jpg','phone',6,128,4.7,0,1,0,'{\"Màn hình\":\"6.56\\\", IPS LCD 90Hz\",\"Camera sau\":\"50MP, 0.08MP\",\"Camera trước\":\"8MP\",\"CPU\":\"MediaTek Helio G85\",\"RAM\":\"6GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"5000mAh, 15W\"}','Điện thoại Vivo giá rẻ dưới 4 triệu sở hữu pin trâu 5000mAh, kháng bụi nước IP54 và bộ nhớ 128GB rộng rãi.',1,'2026-11-05 15:14:30','2026-11-05 15:19:58',20,30),(42,'Realme GT 6 5G 512GB','Realme',15990000.00,17990000.00,11,'https://cdn.tgdd.vn/Products/Images/42/319658/realme-c67-xanh-thumb-600x600.jpg','phone',16,512,4.9,1,0,0,'{\"Màn hình\":\"6.78\\\", LTPO AMOLED 120Hz 6000 nits\",\"Camera sau\":\"50MP Sony LYT-808 OIS, 50MP Tele, 8MP\",\"Camera trước\":\"32MP\",\"CPU\":\"Snapdragon 8s Gen 3\",\"RAM\":\"16GB\",\"Bộ nhớ trong\":\"512GB\",\"Pin\":\"5500mAh, 120W SuperVOOC\"}','Flagship killer đích thực với màn hình sáng 6000 nits, chip Snapdragon 8s Gen 3 chiến mọi tựa game nặng.',1,'2026-11-05 15:14:31','2026-11-18 16:03:46',18,30),(43,'Realme 12 Pro+ 5G 512GB','Realme',11990000.00,13990000.00,14,'https://cdn.tgdd.vn/Products/Images/42/360344/realme-c85-8gb-128gb-den-thumb.jpg','phone',12,512,4.9,1,1,0,'{\"Màn hình\":\"6.7\\\", AMOLED 120Hz cong 3D\",\"Camera sau\":\"50MP OIS, 64MP Tiềm vọng Zoom 3x, 8MP\",\"Camera trước\":\"32MP\",\"CPU\":\"Snapdragon 7s Gen 2 5G\",\"RAM\":\"12GB\",\"Bộ nhớ trong\":\"512GB\",\"Pin\":\"5000mAh, 67W\"}','Mặt lưng da sinh học chế tác theo phong cách đồng hồ Thụy Sĩ cao cấp, trang bị ống kính tiềm vọng 64MP.',1,'2026-11-05 15:14:31','2026-11-27 02:01:42',19,30),(44,'Realme 12 256GB','Realme',6990000.00,7990000.00,13,'https://cdn.tgdd.vn/Products/Images/42/357832/realme-c85-pro-tim-thumb.jpg','phone',8,256,4.8,0,1,1,'{\"Màn hình\":\"6.67\\\", AMOLED 120Hz 2000 nits\",\"Camera sau\":\"50MP Sony LYT-600 OIS, 2MP\",\"Camera trước\":\"16MP\",\"CPU\":\"Snapdragon 685 8 nhân\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"5000mAh, 67W SuperVOOC\"}','Camera Sony LYT-600 chống rung OIS kết hợp sạc nhanh 67W và màn hình AMOLED siêu sáng.',1,'2026-11-05 15:14:31','2026-11-09 07:02:47',20,30),(45,'Realme 11 Pro 5G 256GB','Realme',8990000.00,10990000.00,18,'http://localhost:5000/uploads/img-1794478036797-503620847.jpg','phone',8,256,4.8,0,0,1,'{\"Màn hình\":\"6.7\\\", AMOLED 120Hz cong tràn viền\",\"Camera sau\":\"100MP OIS, 2MP\",\"Camera trước\":\"16MP\",\"CPU\":\"MediaTek Dimensity 7050 5G\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"256GB\",\"Pin\":\"5000mAh, 67W\"}','Thiết kế mặt lưng da sang trọng bởi cựu nhà thiết kế Gucci, camera 100MP OIS chụp ảnh siêu chi tiết.',1,'2026-11-05 15:14:32','2026-11-27 01:50:32',20,30),(46,'Realme C67 128GB','Realme',4590000.00,5290000.00,13,'https://cdn.tgdd.vn/Products/Images/42/319658/realme-c67-xanh-thumb-600x600.jpg','phone',8,128,4.7,0,1,3,'{\"Màn hình\":\"6.72\\\", IPS LCD 90Hz FHD+\",\"Camera sau\":\"108MP Zoom 3x, 2MP\",\"Camera trước\":\"8MP\",\"CPU\":\"Snapdragon 685 8 nhân\",\"RAM\":\"8GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"5000mAh, 33W\"}','Camera 108MP sắc nét nhất tầm giá dưới 5 triệu, loa kép Stereo sống động và chip Snapdragon 685 mượt mà.',1,'2026-11-05 15:14:32','2026-11-23 09:04:44',20,30),(47,'Realme C65 128GB','Realme',3690000.00,4290000.00,14,'https://cdn.tgdd.vn/Products/Images/42/343066/realme-15-5g-hong-thumb.jpg','phone',6,128,4.7,0,1,1,'{\"Màn hình\":\"6.67\\\", IPS LCD 90Hz\",\"Camera sau\":\"50MP, 2MP\",\"Camera trước\":\"8MP\",\"CPU\":\"MediaTek Helio G85\",\"RAM\":\"6GB\",\"Bộ nhớ trong\":\"128GB\",\"Pin\":\"5000mAh, 45W\"}','Thiết kế siêu mỏng 7.64mm, chứng nhận mượt mà 4 năm TÜV SÜD cùng sạc nhanh 45W vượt trội phân khúc.',1,'2026-11-05 15:14:32','2026-11-18 16:19:39',18,30),(50,'test','Xiaomi',2000.00,48000.00,96,'http://localhost:5000/uploads/img-1795743886794-303913180.jpg','phone',4,64,5,0,0,0,'{\"Màn hình\":\"6.7\\\", AMOLED\",\"Camera sau\":\"48MP, 48MP, 12MP\",\"Camera trước\":\"12MP\",\"CPU\":\"Apple A20 Pro\",\"RAM\":\"4GB\",\"Bộ nhớ trong\":\"64GB\",\"Pin\":\"5000mAh, 67W\"}','tếtt',1,'2026-11-27 01:44:49','2026-12-01 16:56:39',18,30);
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reviews`
--

DROP TABLE IF EXISTS `reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reviews` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint(20) unsigned NOT NULL COMMENT 'Mã sản phẩm được đánh giá',
  `user_id` bigint(20) unsigned DEFAULT NULL COMMENT 'Mã người dùng (nếu đã đăng nhập)',
  `name` varchar(100) NOT NULL COMMENT 'Tên người đánh giá',
  `email` varchar(100) DEFAULT NULL COMMENT 'Email người đánh giá',
  `phone` varchar(20) DEFAULT NULL COMMENT 'SĐT người đánh giá',
  `rating` tinyint(3) unsigned NOT NULL DEFAULT 5 COMMENT 'Số sao đánh giá (1-5)',
  `comment` text NOT NULL COMMENT 'Nội dung nhận xét',
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'approved' COMMENT 'Trạng thái kiểm duyệt',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_reviews_product_id` (`product_id`),
  KEY `idx_reviews_user_id` (`user_id`),
  KEY `idx_reviews_status` (`status`),
  CONSTRAINT `fk_reviews_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reviews_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reviews`
--

LOCK TABLES `reviews` WRITE;
/*!40000 ALTER TABLE `reviews` DISABLE KEYS */;
INSERT INTO `reviews` VALUES (1,42,4,'huy','huy@005gmail.com',NULL,4,'cần trải nghiệm thêm','approved','2026-11-07 16:12:06','2026-11-07 16:12:20'),(2,45,11,'Yuji Yeo','yeoyuji123@gmail.com',NULL,4,'giao hàng nhanh','approved','2026-11-18 16:23:58','2026-11-18 16:24:08');
/*!40000 ALTER TABLE `reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `settings`
--

DROP TABLE IF EXISTS `settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `settings` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `key` varchar(100) NOT NULL COMMENT 'Khóa cấu hình (vd: general, contact, banners)',
  `value` text DEFAULT NULL COMMENT 'Giá trị cấu hình hệ thống',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `key` (`key`),
  KEY `idx_settings_key` (`key`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `settings`
--

LOCK TABLES `settings` WRITE;
/*!40000 ALTER TABLE `settings` DISABLE KEYS */;
INSERT INTO `settings` VALUES (1,'websiteName','','2026-10-21 16:41:56','2026-12-01 17:23:38'),(2,'hotline','0961157102','2026-10-21 16:41:56','2026-11-05 16:47:26'),(3,'email','info@thegioididong.com','2026-10-21 16:41:56','2026-10-21 16:41:56'),(4,'address','123 Đường ABC, Quận 1, TP.HCM','2026-10-21 16:41:56','2026-10-21 16:41:56'),(5,'admin_payments','[{\"name\":\"Thanh toán khi nhận hàng (COD)\",\"logo\":\"\",\"description\":\"Kiểm tra hàng trước khi thanh toán tiền mặt\",\"fee\":0,\"active\":true},{\"name\":\"Chuyển khoản ngân hàng (VietQR)\",\"logo\":\"\",\"description\":\"Chuyển khoản nhanh 24/7 qua mã QR ngân hàng\",\"fee\":0,\"active\":true},{\"name\":\"Ví điện tử MoMo\",\"logo\":\"\",\"description\":\"Thanh toán siêu tốc qua ứng dụng MoMo\",\"fee\":0,\"active\":true}]','2026-11-05 18:11:03','2026-11-05 18:11:03'),(6,'popularity_interaction_metrics','{\"searchCounts\":{\"5\":1,\"7\":1,\"8\":1,\"9\":2,\"10\":2,\"11\":2,\"12\":1,\"13\":1,\"14\":2,\"15\":2,\"16\":1,\"17\":1,\"18\":2,\"19\":2,\"20\":1,\"21\":1,\"22\":1,\"45\":1},\"cartCounts\":{\"8\":1,\"9\":3,\"15\":3,\"28\":1,\"31\":3,\"36\":5,\"38\":1,\"40\":1,\"42\":4,\"43\":2,\"45\":3,\"47\":5,\"50\":7,\"acc_16\":10,\"acc_9\":1,\"acc_22\":1,\"acc_21\":2}}','2026-11-06 16:10:09','2026-12-01 16:56:26'),(7,'admin_notifications_read_ids','[\"cancel:14\",\"product_stock:31:1\",\"order:15\",\"cancel:10\",\"cancel:12\",\"order:11\",\"order:18\",\"cancel:17\",\"payment:27\"]','2026-11-18 16:36:07','2026-12-01 16:57:33'),(8,'shippingFee','0','2026-11-18 17:11:16','2026-11-18 17:11:16'),(9,'instagram','','2026-11-18 17:11:16','2026-11-18 17:11:16'),(10,'facebook','https://www.facebook.com/share/1a3K9sVePp/?mibextid=wwXIfr','2026-11-18 17:11:16','2026-12-01 17:13:18'),(11,'zalo','0961157102','2026-11-18 17:11:16','2026-12-01 17:13:18'),(12,'freeShipMin','0','2026-11-18 17:11:16','2026-11-18 17:11:16'),(13,'youtube','https://www.youtube.com/@HuyTr%C6%B0%E1%BB%9Dng-s6l','2026-11-18 17:11:16','2026-12-01 17:13:18'),(14,'admin_banners','[{\"title\":\"iPhone 15 Pro Max & Galaxy S24 Ultra - Thu Cũ Đổi Mới\",\"image\":\"https://cdn.tgdd.vn/Products/Images/42/305658/iphone-15-pro-max-blue-thumbnew-600x600.jpg\",\"link\":\"../pages/sanpham.html?brand=Apple\",\"active\":true},{\"title\":\"Siêu Sale Điện Thoại Chính Hãng - Giảm Đến 50%\",\"image\":\"../images/banners/08Oct Anis  Free Upload .png\",\"link\":\"\",\"active\":true}]','2026-12-01 17:12:02','2026-12-01 17:14:06'),(15,'websiteLogo','http://localhost:5000/uploads/img-1796145768450-776781573.svg','2026-12-01 17:22:54','2026-12-01 17:22:54');
/*!40000 ALTER TABLE `settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_addresses`
--

DROP TABLE IF EXISTS `user_addresses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `user_addresses` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL COMMENT 'ID tài khoản sở hữu',
  `receiver_name` varchar(100) NOT NULL COMMENT 'Họ tên người nhận hàng',
  `receiver_phone` varchar(20) NOT NULL COMMENT 'Số điện thoại nhận hàng',
  `province` varchar(100) NOT NULL COMMENT 'Tỉnh / Thành phố',
  `district` varchar(100) NOT NULL COMMENT 'Quận / Huyện',
  `ward` varchar(100) NOT NULL COMMENT 'Phường / Xã',
  `street_address` varchar(255) NOT NULL COMMENT 'Số nhà, tên đường cụ thể',
  `address_type` enum('home','office','other') NOT NULL DEFAULT 'home' COMMENT 'Loại: Nhà riêng / Văn phòng / Khác',
  `is_default` tinyint(1) NOT NULL DEFAULT 0 COMMENT 'Địa chỉ mặc định (1: có, 0: không)',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_addresses_user_id` (`user_id`),
  KEY `idx_addresses_default` (`user_id`,`is_default`),
  CONSTRAINT `fk_addresses_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_addresses`
--

LOCK TABLES `user_addresses` WRITE;
/*!40000 ALTER TABLE `user_addresses` DISABLE KEYS */;
INSERT INTO `user_addresses` VALUES (1,2,'Nguyễn Văn A','0987654321','TP. Hồ Chí Minh','Quận 1','Phường Bến Nghé','77 Nguyễn Huệ','home',1,'2026-10-21 16:41:56','2026-10-21 16:41:56'),(2,2,'Nguyễn Văn A (Cơ quan)','0987654321','TP. Hồ Chí Minh','Quận 1','Phường Bến Nghé','Tòa nhà Bitexco, 2 Hải Triều','office',0,'2026-10-21 16:41:56','2026-10-21 16:41:56'),(3,9,'Huy Phan','0924268940','Tỉnh Vĩnh Long','','Xã Nhị Trường','ứdef','home',1,'2026-11-18 16:03:45','2026-11-18 16:03:45'),(4,11,'Yuji Yeo','0945955314','Tỉnh Vĩnh Long','','Xã Nhị Trường','ấp là ca a','home',1,'2026-11-18 16:14:36','2026-11-18 16:14:36'),(5,3,'Huy Trường','0914767372','Tỉnh Vĩnh Long','','Xã Nhị Trường','đường trường chinh,số nhà 129','home',1,'2026-11-19 09:34:51','2026-11-19 09:34:51'),(6,12,'trang my','0976902128','Thành phố Hồ Chí Minh','','Phường Bến Thành','hh','home',1,'2026-11-22 15:28:18','2026-11-22 15:28:18');
/*!40000 ALTER TABLE `user_addresses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_browsing_history`
--

DROP TABLE IF EXISTS `user_browsing_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `user_browsing_history` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL COMMENT 'ID người dùng',
  `product_id` bigint(20) unsigned NOT NULL COMMENT 'ID sản phẩm đã xem',
  `view_count` int(10) unsigned NOT NULL DEFAULT 1 COMMENT 'Số lần xem sản phẩm này',
  `last_viewed_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp() COMMENT 'Thời điểm xem gần nhất',
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_product_history` (`user_id`,`product_id`),
  KEY `idx_history_user_time` (`user_id`,`last_viewed_at`),
  KEY `fk_history_product` (`product_id`),
  CONSTRAINT `fk_history_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_history_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_browsing_history`
--

LOCK TABLES `user_browsing_history` WRITE;
/*!40000 ALTER TABLE `user_browsing_history` DISABLE KEYS */;
INSERT INTO `user_browsing_history` VALUES (2,2,9,3,'2026-11-05 15:14:41'),(3,4,46,2,'2026-11-09 15:17:55'),(4,4,44,1,'2026-11-09 07:02:47'),(5,4,21,1,'2026-11-09 07:02:54'),(6,4,47,1,'2026-11-09 07:03:00'),(7,4,31,3,'2026-11-09 15:00:48'),(8,13,46,1,'2026-11-23 09:04:44'),(9,9,45,1,'2026-11-27 01:50:32'),(10,9,39,1,'2026-11-27 01:51:20');
/*!40000 ALTER TABLE `user_browsing_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_notifications`
--

DROP TABLE IF EXISTS `user_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `user_notifications` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL COMMENT 'ID người dùng nhận thông báo',
  `title` varchar(255) NOT NULL COMMENT 'Tiêu đề thông báo',
  `content` text NOT NULL COMMENT 'Nội dung chi tiết thông báo',
  `type` enum('order','promotion','system') NOT NULL DEFAULT 'system' COMMENT 'Loại thông báo',
  `is_read` tinyint(1) NOT NULL DEFAULT 0 COMMENT 'Trạng thái đã đọc (1: đã đọc, 0: chưa)',
  `link` varchar(255) DEFAULT NULL COMMENT 'Link liên kết khi click thông báo',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_notifications_user_read` (`user_id`,`is_read`),
  KEY `idx_notifications_created` (`created_at`),
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_notifications`
--

LOCK TABLES `user_notifications` WRITE;
/*!40000 ALTER TABLE `user_notifications` DISABLE KEYS */;
INSERT INTO `user_notifications` VALUES (1,2,'Chào mừng thành viên mới!','Chào mừng bạn đến với Thế Giới Di Động. Bạn nhận được ưu đãi giảm giá 5% cho đơn hàng đầu tiên!','system',0,'/pages/sanpham.html','2026-10-21 16:41:56'),(2,2,'iPhone 15 Pro Max đang có giá sốc','Sản phẩm bạn đang theo dõi trong Danh sách yêu thích vừa giảm giá 14% hôm nay.','promotion',0,'/pages/chitiet.html?id=1','2026-10-21 16:41:56'),(3,3,'Thanh toán QR thành công đơn #TGDD4402773130','Hệ thống đã nhận 2.000₫ và tự động xác nhận đơn hàng. Cửa hàng đang chuẩn bị hàng để giao cho bạn.','order',0,'account.html','2026-12-01 16:55:20'),(4,3,'Thanh toán QR thành công đơn #TGDD4419905826','Hệ thống đã nhận 2.000₫ và tự động xác nhận đơn hàng. Cửa hàng đang chuẩn bị hàng để giao cho bạn.','order',0,'account.html','2026-12-01 16:57:13');
/*!40000 ALTER TABLE `user_notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_preferences`
--

DROP TABLE IF EXISTS `user_preferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `user_preferences` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL COMMENT 'ID người dùng',
  `favorite_brands` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'Mảng hãng yêu thích: ["Apple", "Samsung"]' CHECK (json_valid(`favorite_brands`)),
  `min_budget` decimal(15,2) DEFAULT 0.00 COMMENT 'Ngân sách tối thiểu quan tâm',
  `max_budget` decimal(15,2) DEFAULT 0.00 COMMENT 'Ngân sách tối đa quan tâm',
  `survey_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`survey_data`)),
  `onboarding_completed` tinyint(1) NOT NULL DEFAULT 0,
  `theme_mode` enum('light','dark') NOT NULL DEFAULT 'light' COMMENT 'Chế độ giao diện cá nhân',
  `receive_promotions` tinyint(1) NOT NULL DEFAULT 1 COMMENT 'Đồng ý nhận email/thông báo khuyến mãi',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `idx_preferences_user` (`user_id`),
  CONSTRAINT `fk_preferences_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_preferences`
--

LOCK TABLES `user_preferences` WRITE;
/*!40000 ALTER TABLE `user_preferences` DISABLE KEYS */;
INSERT INTO `user_preferences` VALUES (1,2,'[\"Apple\",\"Samsung\"]',15000000.00,35000000.00,NULL,0,'light',1,'2026-10-21 16:41:56','2026-10-21 16:41:56'),(2,4,'[\"Apple\"]',0.00,0.00,'{\"usageNeeds\":[\"gaming\",\"camera\",\"battery\",\"daily\"],\"ramStorageLevel\":\"high\",\"screenPreference\":\"compact\",\"accessoryTypes\":[\"headphone\",\"charger\"],\"prioritizeDiscount\":true,\"completedAt\":\"2026-10-22T06:43:15.911Z\"}',1,'light',1,'2026-10-21 19:26:47','2026-10-22 06:43:15'),(4,5,'[]',0.00,0.00,NULL,1,'light',1,'2026-10-22 12:23:24','2026-10-22 12:24:03'),(6,7,'[\"Apple\"]',0.00,7000000.00,'{\"usageNeeds\":[\"gaming\"],\"ramStorageLevel\":\"standard\",\"screenPreference\":\"large\",\"accessoryTypes\":[],\"prioritizeDiscount\":true,\"completedAt\":\"2026-10-22T16:30:50.689Z\"}',1,'light',1,'2026-10-22 16:29:34','2026-10-22 16:30:50'),(7,8,'[\"OPPO\"]',0.00,0.00,'{\"usageNeeds\":[\"gaming\"],\"ramStorageLevel\":\"standard\",\"screenPreference\":\"compact\",\"accessoryTypes\":[],\"prioritizeDiscount\":false,\"completedAt\":\"2026-10-23T05:59:46.512Z\"}',1,'light',1,'2026-10-23 05:59:22','2026-10-23 05:59:46'),(8,10,'[]',0.00,0.00,NULL,0,'light',1,'2026-10-30 15:32:36','2026-10-30 15:32:36'),(9,9,'[\"Apple\"]',15000000.00,25000000.00,'{\"budgetSelected\":true,\"usageNeeds\":[\"camera\"],\"ramStorageLevel\":\"standard\",\"screenPreference\":\"compact\",\"accessoryTypes\":[],\"prioritizeDiscount\":false,\"lastStep\":5,\"completedCount\":5,\"totalSteps\":5,\"completedAt\":\"2026-11-12T08:35:32.276Z\"}',1,'light',1,'2026-11-12 08:35:09','2026-11-12 08:35:32'),(10,3,'[\"Apple\"]',0.00,7000000.00,'{\"budgetSelected\":true,\"usageNeeds\":[\"daily\"],\"ramStorageLevel\":\"basic\",\"screenPreference\":\"large\",\"accessoryTypes\":[],\"prioritizeDiscount\":false,\"lastStep\":5,\"completedCount\":5,\"totalSteps\":5,\"completedAt\":\"2026-11-12T09:56:57.687Z\"}',1,'light',1,'2026-11-12 09:56:17','2026-11-12 09:56:57'),(11,11,'[\"Samsung\"]',15000000.00,25000000.00,'{\"budgetSelected\":true,\"usageNeeds\":[\"battery\"],\"ramStorageLevel\":\"standard\",\"screenPreference\":\"large\",\"accessoryTypes\":[],\"prioritizeDiscount\":false,\"lastStep\":5,\"completedCount\":5,\"totalSteps\":5,\"completedAt\":\"2026-11-12T16:17:08.376Z\"}',1,'light',1,'2026-11-12 16:16:50','2026-11-12 16:17:08'),(12,12,'[\"Vivo\"]',15000000.00,25000000.00,'{\"budgetSelected\":true,\"usageNeeds\":[\"gaming\"],\"ramStorageLevel\":\"standard\",\"screenPreference\":\"compact\",\"accessoryTypes\":[],\"prioritizeDiscount\":false,\"lastStep\":5,\"completedCount\":5,\"totalSteps\":5,\"completedAt\":\"2026-11-22T15:26:46.509Z\"}',1,'light',1,'2026-11-22 15:21:02','2026-11-22 15:26:46'),(13,13,'[]',0.00,0.00,'{\"budgetSelected\":false,\"usageNeeds\":[],\"ramStorageLevel\":\"\",\"screenPreference\":\"\",\"accessoryTypes\":[],\"prioritizeDiscount\":false,\"lastStep\":1,\"completedCount\":0,\"totalSteps\":5,\"completedAt\":null}',0,'light',1,'2026-11-23 09:04:01','2026-11-23 09:04:17');
/*!40000 ALTER TABLE `user_preferences` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_wishlists`
--

DROP TABLE IF EXISTS `user_wishlists`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `user_wishlists` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL COMMENT 'ID người dùng',
  `product_id` bigint(20) unsigned NOT NULL COMMENT 'ID sản phẩm yêu thích',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_product_wishlist` (`user_id`,`product_id`),
  KEY `idx_wishlists_user` (`user_id`),
  KEY `idx_wishlists_product` (`product_id`),
  CONSTRAINT `fk_wishlist_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_wishlist_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_wishlists`
--

LOCK TABLES `user_wishlists` WRITE;
/*!40000 ALTER TABLE `user_wishlists` DISABLE KEYS */;
INSERT INTO `user_wishlists` VALUES (2,2,8,'2026-11-05 15:14:41'),(3,4,47,'2026-11-05 17:06:51'),(4,4,43,'2026-11-05 17:08:21'),(5,4,45,'2026-11-05 17:09:54'),(6,3,47,'2026-11-12 09:58:07');
/*!40000 ALTER TABLE `user_wishlists` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL COMMENT 'Họ và tên người dùng',
  `email` varchar(100) NOT NULL COMMENT 'Email đăng nhập',
  `phone` varchar(20) NOT NULL COMMENT 'Số điện thoại',
  `password` varchar(255) NOT NULL COMMENT 'Mật khẩu đã băm bcrypt',
  `role` enum('user','admin') NOT NULL DEFAULT 'user' COMMENT 'Vai trò người dùng',
  `avatar` varchar(255) DEFAULT NULL COMMENT 'Đường dẫn file ảnh đại diện',
  `gender` enum('male','female','other') DEFAULT NULL COMMENT 'Giới tính',
  `birthday` date DEFAULT NULL COMMENT 'Ngày sinh',
  `address` varchar(255) DEFAULT NULL COMMENT 'Địa chỉ liên hệ chính',
  `is_survey_completed` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `login_count` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `phone` (`phone`),
  KEY `idx_users_email` (`email`),
  KEY `idx_users_phone` (`phone`),
  KEY `idx_users_role` (`role`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Quản Trị Viên','admin@thegioididong.com','0900000000','$2a$10$F9ZHYlQX2z5lhgeVfqfq2eX6LaAg9YbXN3m2zJF0EdzxNbjXIR9xG','admin','/uploads/avatar-admin.png','male',NULL,NULL,0,'2026-10-21 16:41:56','2026-10-21 16:41:56',0),(2,'Nguyễn Văn A','khachhang@gmail.com','0987654321','$2a$10$9/5/l3ksj5nNMJ7U2Vvy7uP.IPwSlRCqYArOVw/2QXUE7kvvNXweW','user','/uploads/avatar-user.png','male','1995-10-20','77 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM',0,'2026-10-21 16:41:56','2026-10-21 16:41:56',0),(3,'Huy Trường','truonghuyy2005@gmail.com','0914767372','$2a$10$KCXw1nWy2wbB.241/O/vx.sPfh4STopyakC1f5Cp.kVp5dScF1Vsu','admin','https://lh3.googleusercontent.com/a/ACg8ocIT0Odnc1lvtmnJNgZtqNu5OTPcGqSgPOOUPfr0SGCxhNaZzMs=s96-c',NULL,NULL,NULL,1,'2026-10-21 17:09:33','2026-12-01 16:52:02',3),(4,'huy','huy@005gmail.com','0945614725','$2a$10$tNFaKWPQ.OZfpgkA7BsZmuEQ.JD0mhkT57TUaTRwA/zTBAfhFlyLS','user',NULL,NULL,NULL,NULL,1,'2026-10-21 19:26:23','2026-11-09 14:59:43',4),(5,'hy','hy@1gmail.com','0369852147','$2a$10$mHD88yDx63ORNAleqzLTieitsh8HYIYqUy641gLSQkW1C72pdQkem','user',NULL,NULL,NULL,NULL,1,'2026-10-22 12:22:44','2026-10-22 13:27:35',0),(7,'h','h@gmail.com','0369852149','$2a$10$tq3dbz/DiNxljzj4N7KaXuJLu0GFKZt60JHB8mtAA6llBHaEXw0Xq','user',NULL,NULL,NULL,NULL,1,'2026-10-22 16:29:08','2026-10-22 16:30:50',0),(8,'i','i@gmail.com','0578793644','$2a$10$XG3mEnWGdvJBXYPHpjUNsOWyPm5RJTlPTp/wKafhR7mVbEgilcHgq','user',NULL,NULL,NULL,NULL,1,'2026-10-23 05:59:06','2026-10-23 05:59:46',0),(9,'Huy Phan','truonghuygh1303@gmail.com','0924268940','$2a$10$ZjhxK34viBcgA/0DWZCChe3WDiV9A8ujk/B03pEsy4LFVk.Sotu1q','user','https://lh3.googleusercontent.com/a/ACg8ocJa3wd-fAi1HbOg3NKtPpYMpEwzVpeLB5-O3w5Kinfh5k4QBg=s96-c',NULL,NULL,NULL,1,'2026-10-30 08:39:35','2026-11-27 01:46:37',7),(10,'hi','hi@11gmail.com','0123321123','$2a$10$1sXXKqwda4IBDfRiCCCr/edMdIBMvx1rBAcoWjII9f9EJnxjtiGiC','user',NULL,NULL,NULL,NULL,0,'2026-10-30 15:32:17','2026-10-30 15:32:17',0),(11,'Yuji Yeo','yeoyuji123@gmail.com','0945955314','$2a$10$K3IECwZK7UH/swoYVfCU0.sqUphTFX.YAbnsrXXo.JAXI/AsB5mYy','user','https://lh3.googleusercontent.com/a/ACg8ocJN0QNzY3z-Ng5BB9_qHcB0WekhE8ymJtC4RVpaspH4aGt1Cg=s96-c',NULL,NULL,NULL,1,'2026-11-12 16:16:49','2026-11-27 01:59:06',3),(12,'trang my','myt97176@gmail.com','0976902128','$2a$10$AySdpQAMQ/0RNbxbuo476.NVwugxiRZcQnDKdPv4akW1hMcqTenfq','user','https://lh3.googleusercontent.com/a/ACg8ocKm5MsggpB68ctTNg-FJcwpKftl9ZAV_yvCM-x8kXsGWlTG9Q=s96-c',NULL,NULL,NULL,1,'2026-11-22 15:21:02','2026-11-27 02:02:59',2),(13,'long','long98@gmail.com','0122595599','$2a$10$k1tlqo5ZSQ2kWoLskGIfHewMtTnzWC8l/vKln2ERAu45cHKVnMbFu','user',NULL,NULL,NULL,NULL,0,'2026-11-23 09:03:46','2026-11-23 09:04:01',1);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-09  7:57:24
