-- =============================================================================
-- FILE CHUẨN IMPORT VÀO SAP / SYBASE POWERDESIGNER (PHYSICAL DATA MODEL - PDM)
-- Dự án: Website Bán Điện Thoại - Thế Giới Di Động (12 Bảng MySQL)
-- Cách mở trong PowerDesigner:
--   1. Mở PowerDesigner -> File -> Reverse Engineer -> Database...
--   2. Model name: Website_Ban_Dien_Thoai_PDM | DBMS: MySQL 5.0 (hoặc MySQL 8.0)
--   3. Chọn "Using script files" -> Bấm dấu (+) chọn file .sql này -> Bấm OK
--   4. PowerDesigner sẽ tự động sinh toàn bộ 12 bảng & khóa ngoại để bạn tự sửa!
-- =============================================================================

/*==============================================================*/
/* Table: users                                                 */
/*==============================================================*/
CREATE TABLE users (
   id                   INT NOT NULL AUTO_INCREMENT,
   name                 VARCHAR(100) NOT NULL,
   email                VARCHAR(100) NOT NULL,
   phone                VARCHAR(20) DEFAULT NULL,
   password             VARCHAR(255) NOT NULL,
   role                 VARCHAR(20) NOT NULL DEFAULT 'user',
   avatar               VARCHAR(500) DEFAULT NULL,
   gender               VARCHAR(10) DEFAULT NULL,
   birthday             DATE DEFAULT NULL,
   address              TEXT DEFAULT NULL,
   is_survey_completed  TINYINT(1) NOT NULL DEFAULT 0,
   created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id),
   UNIQUE KEY AK_USERS_EMAIL (email),
   UNIQUE KEY AK_USERS_PHONE (phone)
);

/*==============================================================*/
/* Table: products                                              */
/*==============================================================*/
CREATE TABLE products (
   id                   INT NOT NULL AUTO_INCREMENT,
   name                 VARCHAR(255) NOT NULL,
   brand                VARCHAR(50) NOT NULL,
   price                BIGINT NOT NULL DEFAULT 0,
   old_price            BIGINT DEFAULT NULL,
   discount             INT DEFAULT 0,
   image                VARCHAR(500) DEFAULT NULL,
   category             VARCHAR(50) DEFAULT 'smartphone',
   ram                  INT DEFAULT NULL,
   storage              INT DEFAULT NULL,
   rating               DECIMAL(3,2) DEFAULT 5.00,
   hot                  TINYINT(1) DEFAULT 0,
   best_selling         TINYINT(1) DEFAULT 0,
   view_count           INT DEFAULT 0,
   specs                TEXT DEFAULT NULL,
   description          TEXT DEFAULT NULL,
   is_active            TINYINT(1) DEFAULT 1,
   created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id)
);

/*==============================================================*/
/* Table: accessories                                           */
/*==============================================================*/
CREATE TABLE accessories (
   id                   INT NOT NULL AUTO_INCREMENT,
   name                 VARCHAR(255) NOT NULL,
   type                 VARCHAR(50) NOT NULL,
   price                BIGINT NOT NULL DEFAULT 0,
   old_price            BIGINT DEFAULT NULL,
   image                VARCHAR(500) DEFAULT NULL,
   description          TEXT DEFAULT NULL,
   rating               DECIMAL(3,2) DEFAULT 5.00,
   is_active            TINYINT(1) DEFAULT 1,
   created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id)
);

/*==============================================================*/
/* Table: orders                                                */
/*==============================================================*/
CREATE TABLE orders (
   id                   INT NOT NULL AUTO_INCREMENT,
   order_code           VARCHAR(30) NOT NULL,
   user_id              INT DEFAULT NULL,
   customer_name        VARCHAR(100) NOT NULL,
   customer_email       VARCHAR(100) DEFAULT NULL,
   customer_phone       VARCHAR(20) NOT NULL,
   shipping_address     TEXT NOT NULL,
   payment_method       VARCHAR(20) NOT NULL DEFAULT 'cod',
   payment_status       VARCHAR(20) NOT NULL DEFAULT 'unpaid',
   order_status         VARCHAR(20) NOT NULL DEFAULT 'pending',
   total_amount         BIGINT NOT NULL DEFAULT 0,
   shipping_fee         BIGINT NOT NULL DEFAULT 0,
   discount_amount      BIGINT NOT NULL DEFAULT 0,
   final_amount         BIGINT NOT NULL DEFAULT 0,
   notes                TEXT DEFAULT NULL,
   created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id),
   UNIQUE KEY AK_ORDERS_CODE (order_code),
   CONSTRAINT FK_ORDERS_USERS FOREIGN KEY (user_id)
      REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
);

/*==============================================================*/
/* Table: order_items                                           */
/*==============================================================*/
CREATE TABLE order_items (
   id                   INT NOT NULL AUTO_INCREMENT,
   order_id             INT NOT NULL,
   product_id           INT DEFAULT NULL,
   product_name         VARCHAR(255) NOT NULL,
   product_image        VARCHAR(500) DEFAULT NULL,
   price                BIGINT NOT NULL DEFAULT 0,
   quantity             INT NOT NULL DEFAULT 1,
   subtotal             BIGINT NOT NULL DEFAULT 0,
   created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id),
   CONSTRAINT FK_ORDER_ITEMS_ORDERS FOREIGN KEY (order_id)
      REFERENCES orders (id) ON DELETE CASCADE ON UPDATE CASCADE,
   CONSTRAINT FK_ORDER_ITEMS_PRODUCTS FOREIGN KEY (product_id)
      REFERENCES products (id) ON DELETE SET NULL ON UPDATE CASCADE
);

/*==============================================================*/
/* Table: reviews                                               */
/*==============================================================*/
CREATE TABLE reviews (
   id                   INT NOT NULL AUTO_INCREMENT,
   product_id           INT NOT NULL,
   user_id              INT DEFAULT NULL,
   name                 VARCHAR(100) NOT NULL,
   email                VARCHAR(100) DEFAULT NULL,
   phone                VARCHAR(20) DEFAULT NULL,
   rating               TINYINT NOT NULL DEFAULT 5,
   comment              TEXT NOT NULL,
   status               VARCHAR(20) NOT NULL DEFAULT 'pending',
   created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id),
   CONSTRAINT FK_REVIEWS_PRODUCTS FOREIGN KEY (product_id)
      REFERENCES products (id) ON DELETE CASCADE ON UPDATE CASCADE,
   CONSTRAINT FK_REVIEWS_USERS FOREIGN KEY (user_id)
      REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
);

/*==============================================================*/
/* Table: settings                                              */
/*==============================================================*/
CREATE TABLE settings (
   id                   INT NOT NULL AUTO_INCREMENT,
   setting_key          VARCHAR(100) NOT NULL,
   setting_value        TEXT DEFAULT NULL,
   created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id),
   UNIQUE KEY AK_SETTINGS_KEY (setting_key)
);

/*==============================================================*/
/* Table: user_preferences                                      */
/*==============================================================*/
CREATE TABLE user_preferences (
   id                   INT NOT NULL AUTO_INCREMENT,
   user_id              INT NOT NULL,
   favorite_brands      TEXT DEFAULT NULL,
   min_budget           BIGINT DEFAULT 0,
   max_budget           BIGINT DEFAULT 100000000,
   survey_data          TEXT DEFAULT NULL,
   onboarding_completed TINYINT(1) DEFAULT 0,
   theme_mode           VARCHAR(20) DEFAULT 'light',
   receive_promotions   TINYINT(1) DEFAULT 1,
   created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id),
   UNIQUE KEY AK_USER_PREFERENCES_USER (user_id),
   CONSTRAINT FK_USER_PREF_USERS FOREIGN KEY (user_id)
      REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

/*==============================================================*/
/* Table: user_addresses                                        */
/*==============================================================*/
CREATE TABLE user_addresses (
   id                   INT NOT NULL AUTO_INCREMENT,
   user_id              INT NOT NULL,
   receiver_name        VARCHAR(100) NOT NULL,
   receiver_phone       VARCHAR(20) NOT NULL,
   province             VARCHAR(100) NOT NULL,
   district             VARCHAR(100) NOT NULL,
   ward                 VARCHAR(100) NOT NULL,
   street_address       VARCHAR(255) NOT NULL,
   address_type         VARCHAR(20) NOT NULL DEFAULT 'home',
   is_default           TINYINT(1) NOT NULL DEFAULT 0,
   created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id),
   CONSTRAINT FK_USER_ADDR_USERS FOREIGN KEY (user_id)
      REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

/*==============================================================*/
/* Table: user_wishlists                                        */
/*==============================================================*/
CREATE TABLE user_wishlists (
   id                   INT NOT NULL AUTO_INCREMENT,
   user_id              INT NOT NULL,
   product_id           INT NOT NULL,
   created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id),
   CONSTRAINT FK_WISHLIST_USERS FOREIGN KEY (user_id)
      REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
   CONSTRAINT FK_WISHLIST_PRODUCTS FOREIGN KEY (product_id)
      REFERENCES products (id) ON DELETE CASCADE ON UPDATE CASCADE
);

/*==============================================================*/
/* Table: user_browsing_history                                 */
/*==============================================================*/
CREATE TABLE user_browsing_history (
   id                   INT NOT NULL AUTO_INCREMENT,
   user_id              INT NOT NULL,
   product_id           INT NOT NULL,
   view_count           INT NOT NULL DEFAULT 1,
   last_viewed_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id),
   CONSTRAINT FK_HISTORY_USERS FOREIGN KEY (user_id)
      REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
   CONSTRAINT FK_HISTORY_PRODUCTS FOREIGN KEY (product_id)
      REFERENCES products (id) ON DELETE CASCADE ON UPDATE CASCADE
);

/*==============================================================*/
/* Table: user_notifications                                    */
/*==============================================================*/
CREATE TABLE user_notifications (
   id                   INT NOT NULL AUTO_INCREMENT,
   user_id              INT NOT NULL,
   title                VARCHAR(255) NOT NULL,
   content              TEXT NOT NULL,
   type                 VARCHAR(20) NOT NULL DEFAULT 'system',
   is_read              TINYINT(1) NOT NULL DEFAULT 0,
   link                 VARCHAR(255) DEFAULT NULL,
   created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (id),
   CONSTRAINT FK_NOTIF_USERS FOREIGN KEY (user_id)
      REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

