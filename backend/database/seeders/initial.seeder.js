const bcrypt = require('bcryptjs');

module.exports = {
    async run({ sequelize, User, Product, Accessory, Setting, UserAddress, UserWishlist, UserBrowsingHistory, UserPreference, UserNotification }) {
        console.log('🌱 Đang nạp dữ liệu mẫu (Seeding)...');

        // 1. Tạo tài khoản Admin & User mẫu
        const adminPassword = await bcrypt.hash('admin123', 10);
        const userPassword = await bcrypt.hash('user123', 10);

        const [admin] = await User.findOrCreate({
            where: { email: 'admin@thegioididong.com' },
            defaults: {
                name: 'Quản Trị Viên',
                email: 'admin@thegioididong.com',
                phone: '0900000000',
                password: adminPassword,
                role: 'admin',
                gender: 'male',
                avatar: '/uploads/avatar-admin.png'
            }
        });

        const [user] = await User.findOrCreate({
            where: { email: 'khachhang@gmail.com' },
            defaults: {
                name: 'Nguyễn Văn A',
                email: 'khachhang@gmail.com',
                phone: '0987654321',
                password: userPassword,
                role: 'user',
                gender: 'male',
                birthday: '1995-10-20',
                address: '77 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM',
                avatar: '/uploads/avatar-user.png'
            }
        });

        // 2. Tạo 40 sản phẩm điện thoại mẫu (Đủ 6 hãng: Apple, Samsung, Xiaomi, OPPO, Vivo, Realme)
        const sampleProducts = [
            // ================= APPLE (7 sản phẩm) =================
            {
                name: 'iPhone 15 Pro Max 256GB',
                brand: 'Apple',
                price: 29990000,
                oldPrice: 34990000,
                discount: 14,
                image: 'https://cdn.tgdd.vn/Products/Images/42/305658/iphone-15-pro-max-blue-thumbnew-600x600.jpg',
                category: 'phone',
                ram: 8,
                storage: 256,
                rating: 5,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.7", Super Retina XDR OLED',
                    'Camera sau': '48MP, 12MP, 12MP',
                    'Camera trước': '12MP',
                    'CPU': 'Apple A17 Pro',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '4422mAh, 20W'
                },
                description: 'iPhone 15 Pro Max mang đến thiết kế khung viền từ titan chuẩn hàng không vũ trụ, cực nhẹ và bền bỉ, chip A17 Pro đỉnh cao.'
            },
            {
                name: 'iPhone 16 Pro Max 256GB',
                brand: 'Apple',
                price: 34990000,
                oldPrice: 36990000,
                discount: 5,
                image: 'https://cdn.tgdd.vn/Products/Images/42/329149/iphone-16-pro-max-sa-mac-thumb-600x600.jpg',
                category: 'phone',
                ram: 8,
                storage: 256,
                rating: 5,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.9", Super Retina XDR OLED 120Hz',
                    'Camera sau': '48MP, 48MP, 12MP Zoom 5x',
                    'Camera trước': '12MP',
                    'CPU': 'Apple A18 Pro',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '4685mAh, 25W MagSafe'
                },
                description: 'Siêu phẩm iPhone 16 Pro Max với màn hình 6.9 inch lớn nhất lịch sử, nút Điều khiển Camera thông minh và chip A18 Pro vượt trội.'
            },
            {
                name: 'iPhone 16 Pro 128GB',
                brand: 'Apple',
                price: 28990000,
                oldPrice: 30990000,
                discount: 6,
                image: 'https://cdn.tgdd.vn/Products/Images/42/305658/iphone-15-pro-max-blue-thumbnew-600x600.jpg',
                category: 'phone',
                ram: 8,
                storage: 128,
                rating: 4.9,
                hot: true,
                bestSelling: false,
                specs: {
                    'Màn hình': '6.3", Super Retina XDR OLED 120Hz',
                    'Camera sau': '48MP, 48MP, 12MP Zoom 5x',
                    'Camera trước': '12MP',
                    'CPU': 'Apple A18 Pro',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '3582mAh, 25W'
                },
                description: 'Thiết kế nhỏ gọn sang trọng với khung viền Titan cấp 5, camera tele 5x quang học và quay video 4K 120fps Dolby Vision.'
            },
            {
                name: 'iPhone 16 128GB',
                brand: 'Apple',
                price: 22990000,
                oldPrice: 24990000,
                discount: 8,
                image: 'https://cdn.tgdd.vn/Products/Images/42/329135/iphone-16-blue-600x600.png',
                category: 'phone',
                ram: 8,
                storage: 128,
                rating: 4.9,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.1", Super Retina XDR OLED',
                    'Camera sau': '48MP Fusion, 12MP Ultra Wide',
                    'Camera trước': '12MP',
                    'CPU': 'Apple A18',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '3561mAh, 20W'
                },
                description: 'iPhone 16 thế hệ mới trang bị chip A18 mạnh mẽ, nút Tác vụ Action Button và nút Điều khiển Camera tiện lợi.'
            },
            {
                name: 'iPhone 15 128GB',
                brand: 'Apple',
                price: 19690000,
                oldPrice: 22990000,
                discount: 14,
                image: 'https://cdn.tgdd.vn/Products/Images/42/281570/iphone-15-hong-thumb-1-600x600.jpg',
                category: 'phone',
                ram: 6,
                storage: 128,
                rating: 4.9,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.1", Super Retina XDR OLED (Dynamic Island)',
                    'Camera sau': '48MP, 12MP',
                    'Camera trước': '12MP',
                    'CPU': 'Apple A16 Bionic',
                    'RAM': '6GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '3349mAh, 20W USB-C'
                },
                description: 'iPhone 15 sở hữu màn hình Dynamic Island hiện đại, mặt lưng kính pha màu nhám sang trọng và camera chính 48MP.'
            },
            {
                name: 'iPhone 14 128GB',
                brand: 'Apple',
                price: 16490000,
                oldPrice: 19990000,
                discount: 18,
                image: 'https://cdn.tgdd.vn/Products/Images/42/240259/iPhone-14-thumb-tim-1-600x600.jpg',
                category: 'phone',
                ram: 6,
                storage: 128,
                rating: 4.8,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.1", Super Retina XDR OLED',
                    'Camera sau': '12MP, 12MP',
                    'Camera trước': '12MP',
                    'CPU': 'Apple A15 Bionic',
                    'RAM': '6GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '3279mAh, 20W'
                },
                description: 'Hiệu năng bền bỉ cùng chip A15 Bionic 5 nhân GPU, camera chụp thiếu sáng ấn tượng và thời lượng pin cả ngày dài.'
            },
            {
                name: 'iPhone 13 128GB',
                brand: 'Apple',
                price: 13690000,
                oldPrice: 15990000,
                discount: 14,
                image: 'https://cdn.tgdd.vn/Products/Images/42/223602/iphone-13-pink-2-600x600.jpg',
                category: 'phone',
                ram: 4,
                storage: 128,
                rating: 4.9,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.1", Super Retina XDR OLED',
                    'Camera sau': '12MP, 12MP',
                    'Camera trước': '12MP',
                    'CPU': 'Apple A15 Bionic',
                    'RAM': '4GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '3240mAh, 20W'
                },
                description: 'Lựa chọn iPhone quốc dân tầm giá trên 13 triệu với thiết kế cụm camera chéo đặc trưng, màn hình OLED rực rỡ.'
            },

            // ================= SAMSUNG (8 sản phẩm) =================
            {
                name: 'Samsung Galaxy S24 Ultra 5G 256GB',
                brand: 'Samsung',
                price: 27990000,
                oldPrice: 31990000,
                discount: 12,
                image: 'https://cdn.tgdd.vn/Products/Images/42/307174/samsung-galaxy-s24-ultra-grey-thumbnew-600x600.jpg',
                category: 'phone',
                ram: 12,
                storage: 256,
                rating: 5,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.8", Dynamic AMOLED 2X',
                    'Camera sau': '200MP, 50MP, 12MP, 10MP',
                    'Camera trước': '12MP',
                    'CPU': 'Snapdragon 8 Gen 3 for Galaxy',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '5000mAh, 45W'
                },
                description: 'Quyền năng Galaxy AI đỉnh cao trên Galaxy S24 Ultra, bút S-Pen quyền lực, camera zoom 100x sắc nét.'
            },
            {
                name: 'Samsung Galaxy Z Fold6 5G 256GB',
                brand: 'Samsung',
                price: 39990000,
                oldPrice: 43990000,
                discount: 9,
                image: 'https://cdn.tgdd.vn/Products/Images/42/320721/samsung-galaxy-z-fold6-xam-thumbn-600x600.jpg',
                category: 'phone',
                ram: 12,
                storage: 256,
                rating: 5,
                hot: true,
                bestSelling: false,
                specs: {
                    'Màn hình': 'Chính 7.6" & Phụ 6.3", Dynamic AMOLED 2X 120Hz',
                    'Camera sau': '50MP, 12MP, 10MP',
                    'Camera trước': '10MP & 4MP ẩn dưới màn hình',
                    'CPU': 'Snapdragon 8 Gen 3 for Galaxy',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '4400mAh, 25W'
                },
                description: 'Tuyệt tác điện thoại gập mỏng nhẹ nhất của Samsung, tích hợp trọn bộ công cụ Galaxy AI hỗ trợ đa nhiệm đỉnh cao.'
            },
            {
                name: 'Samsung Galaxy Z Flip6 5G 256GB',
                brand: 'Samsung',
                price: 24990000,
                oldPrice: 28990000,
                discount: 14,
                image: 'https://cdn.tgdd.vn/Products/Images/42/320722/samsung-galaxy-z-flip6-xanh-thumbn-600x600.jpg',
                category: 'phone',
                ram: 12,
                storage: 256,
                rating: 4.9,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': 'Chính 6.7" & Phụ 3.4", Dynamic AMOLED 2X',
                    'Camera sau': '50MP, 12MP',
                    'Camera trước': '10MP',
                    'CPU': 'Snapdragon 8 Gen 3 for Galaxy',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '4000mAh, 25W'
                },
                description: 'Thiết kế gập vỏ sò nhỏ gọn cá tính, nâng cấp camera chính 50MP và dung lượng pin 4000mAh bền bỉ.'
            },
            {
                name: 'Samsung Galaxy S24+ 5G 256GB',
                brand: 'Samsung',
                price: 21990000,
                oldPrice: 26990000,
                discount: 19,
                image: 'https://cdn.tgdd.vn/Products/Images/42/307172/samsung-galaxy-s24-plus-violet-thumbnew-600x600.jpg',
                category: 'phone',
                ram: 12,
                storage: 256,
                rating: 4.8,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.7", Dynamic AMOLED 2X QHD+ 120Hz',
                    'Camera sau': '50MP, 12MP, 10MP',
                    'Camera trước': '12MP',
                    'CPU': 'Exynos 2400',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '4900mAh, 45W'
                },
                description: 'Màn hình QHD+ siêu nét cùng tính năng Khoanh tròn để tìm kiếm, Phiên dịch trực tiếp Galaxy AI.'
            },
            {
                name: 'Samsung Galaxy S23 FE 5G 128GB',
                brand: 'Samsung',
                price: 11890000,
                oldPrice: 14890000,
                discount: 20,
                image: 'https://cdn.tgdd.vn/Products/Images/42/306994/samsung-galaxy-s23-fe-mint-thumbnew-600x600.jpg',
                category: 'phone',
                ram: 8,
                storage: 128,
                rating: 4.7,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.4", Dynamic AMOLED 2X 120Hz',
                    'Camera sau': '50MP, 12MP, 8MP Zoom 3x',
                    'Camera trước': '10MP',
                    'CPU': 'Exynos 2200 8 nhân',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '4500mAh, 25W'
                },
                description: 'Trải nghiệm nhiếp ảnh mắt thần bóng đêm và tính năng Galaxy AI cao cấp trong tầm giá hơn 11 triệu đồng.'
            },
            {
                name: 'Samsung Galaxy A55 5G 256GB',
                brand: 'Samsung',
                price: 9690000,
                oldPrice: 10990000,
                discount: 12,
                image: 'https://cdn.tgdd.vn/Products/Images/42/322096/samsung-galaxy-a55-5g-xanh-thumb-1-600x600.jpg',
                category: 'phone',
                ram: 8,
                storage: 256,
                rating: 4.8,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.6", Super AMOLED 120Hz',
                    'Camera sau': '50MP OIS, 12MP, 5MP',
                    'Camera trước': '32MP',
                    'CPU': 'Exynos 1480 8 nhân',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '5000mAh, 25W'
                },
                description: 'Khung viền kim loại sang trọng, mặt lưng kính Gorilla Glass Victus+ và kháng nước IP67 bền bỉ.'
            },
            {
                name: 'Samsung Galaxy A35 5G 128GB',
                brand: 'Samsung',
                price: 7490000,
                oldPrice: 8290000,
                discount: 10,
                image: 'https://cdn.tgdd.vn/Products/Images/42/307174/samsung-galaxy-s24-ultra-grey-thumbnew-600x600.jpg',
                category: 'phone',
                ram: 8,
                storage: 128,
                rating: 4.7,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.6", Super AMOLED 120Hz',
                    'Camera sau': '50MP OIS, 8MP, 5MP',
                    'Camera trước': '13MP',
                    'CPU': 'Exynos 1380 8 nhân',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '5000mAh, 25W'
                },
                description: 'Màn hình Super AMOLED 120Hz mượt mà, camera chống rung quang học OIS sắc nét trong phân khúc tầm trung.'
            },
            {
                name: 'Samsung Galaxy A15 128GB',
                brand: 'Samsung',
                price: 4490000,
                oldPrice: 4990000,
                discount: 10,
                image: 'https://cdn.tgdd.vn/Products/Images/42/307174/samsung-galaxy-s24-ultra-grey-thumbnew-600x600.jpg',
                category: 'phone',
                ram: 8,
                storage: 128,
                rating: 4.8,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.5", Super AMOLED 90Hz',
                    'Camera sau': '50MP, 5MP, 2MP',
                    'Camera trước': '13MP',
                    'CPU': 'MediaTek Helio G99',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '5000mAh, 25W'
                },
                description: 'Điện thoại Samsung giá dưới 5 triệu nổi bật với màn hình Super AMOLED sống động, RAM 8GB đa nhiệm ổn định.'
            },

            // ================= XIAOMI (7 sản phẩm) =================
            {
                name: 'Xiaomi 14 Ultra 5G 512GB',
                brand: 'Xiaomi',
                price: 25990000,
                oldPrice: 29990000,
                discount: 13,
                image: 'https://cdn.tgdd.vn/Products/Images/42/298538/xiaomi-14-green-thumbnew-600x600.jpg',
                category: 'phone',
                ram: 16,
                storage: 512,
                rating: 5,
                hot: true,
                bestSelling: false,
                specs: {
                    'Màn hình': '6.73", AMOLED 2K+',
                    'Camera sau': '4 camera Leica 50MP',
                    'Camera trước': '32MP',
                    'CPU': 'Snapdragon 8 Gen 3',
                    'RAM': '16GB',
                    'Bộ nhớ trong': '512GB',
                    'Pin': '5000mAh, 90W'
                },
                description: 'Ống kính quang học Leica thế hệ mới mang lại chất ảnh điện ảnh tuyệt hảo trên Xiaomi 14 Ultra.'
            },
            {
                name: 'Xiaomi 14 5G 256GB',
                brand: 'Xiaomi',
                price: 19990000,
                oldPrice: 22990000,
                discount: 13,
                image: 'https://cdn.tgdd.vn/Products/Images/42/298538/xiaomi-14-green-thumbnew-600x600.jpg',
                category: 'phone',
                ram: 12,
                storage: 256,
                rating: 4.9,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.36", LTPO AMOLED 1.5K 120Hz',
                    'Camera sau': '3 camera Leica 50MP',
                    'Camera trước': '32MP',
                    'CPU': 'Snapdragon 8 Gen 3',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '4610mAh, 90W'
                },
                description: 'Flagship nhỏ gọn mạnh mẽ với viền màn hình siêu mỏng, ống kính Leica Summilux và sạc siêu tốc 90W.'
            },
            {
                name: 'Xiaomi 14T Pro 5G 512GB',
                brand: 'Xiaomi',
                price: 16990000,
                oldPrice: 18990000,
                discount: 11,
                image: 'https://cdn.tgdd.vn/Products/Images/42/367002/xiaomi-17t-5g-tim-thumb.jpg',
                category: 'phone',
                ram: 12,
                storage: 512,
                rating: 4.9,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.67", AMOLED 1.5K 144Hz',
                    'Camera sau': 'Leica 50MP, 50MP, 12MP',
                    'Camera trước': '32MP',
                    'CPU': 'MediaTek Dimensity 9300+',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '512GB',
                    'Pin': '5000mAh, 120W HyperCharge'
                },
                description: 'Hiệu năng Dimensity 9300+ cực đỉnh kết hợp màn hình 144Hz và hệ thống camera Leica chuyên nghiệp.'
            },
            {
                name: 'Xiaomi 13T 5G 256GB',
                brand: 'Xiaomi',
                price: 10990000,
                oldPrice: 12990000,
                discount: 15,
                image: 'https://cdn.tgdd.vn/Products/Images/42/361269/xiaomi-17-den-thumb.jpg',
                category: 'phone',
                ram: 12,
                storage: 256,
                rating: 4.8,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.67", AMOLED 1.5K 144Hz',
                    'Camera sau': '50MP, 50MP, 12MP Leica',
                    'Camera trước': '20MP',
                    'CPU': 'MediaTek Dimensity 8200-Ultra',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '5000mAh, 67W'
                },
                description: 'Màn hình 144Hz siêu mượt, chuẩn kháng nước IP68 và bộ lọc màu Leica độc quyền trong phân khúc 10 triệu.'
            },
            {
                name: 'Xiaomi Redmi Note 13 Pro+ 5G 256GB',
                brand: 'Xiaomi',
                price: 9490000,
                oldPrice: 10990000,
                discount: 14,
                image: 'https://cdn.tgdd.vn/Products/Images/42/360312/xiaomi-redmi-note-15-pro-5g-8gb-256gb-den-thumb.jpg',
                category: 'phone',
                ram: 8,
                storage: 256,
                rating: 4.8,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.67", AMOLED 1.5K 120Hz cong tràn viền',
                    'Camera sau': '200MP OIS, 8MP, 2MP',
                    'Camera trước': '16MP',
                    'CPU': 'MediaTek Dimensity 7200-Ultra',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '5000mAh, 120W'
                },
                description: 'Màn hình cong 1.5K cao cấp, camera siêu phân giải 200MP và sạc đầy 100% pin chỉ trong 19 phút với củ sạc 120W.'
            },
            {
                name: 'Xiaomi Redmi Note 13 128GB',
                brand: 'Xiaomi',
                price: 4390000,
                oldPrice: 4890000,
                discount: 10,
                image: 'https://cdn.tgdd.vn/Products/Images/42/309831/xiaomi-redmi-note-13-gold-thumb-600x600.jpg',
                category: 'phone',
                ram: 6,
                storage: 128,
                rating: 4.8,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.67", AMOLED 120Hz',
                    'Camera sau': '108MP, 8MP, 2MP',
                    'Camera trước': '16MP',
                    'CPU': 'Snapdragon 685 8 nhân',
                    'RAM': '6GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '5000mAh, 33W'
                },
                description: 'Ông vua phân khúc dưới 5 triệu với màn hình AMOLED viền mỏng 120Hz, camera 108MP và sạc nhanh 33W.'
            },
            {
                name: 'Xiaomi Redmi 13 128GB',
                brand: 'Xiaomi',
                price: 3890000,
                oldPrice: 4290000,
                discount: 9,
                image: 'https://cdn.tgdd.vn/Products/Images/42/360309/xiaomi-redmi-note-15-pro-plus-5g-12gb-256gb-xanh-thumb.jpg',
                category: 'phone',
                ram: 6,
                storage: 128,
                rating: 4.7,
                hot: false,
                bestSelling: false,
                specs: {
                    'Màn hình': '6.79", IPS LCD 90Hz FHD+',
                    'Camera sau': '108MP, 2MP',
                    'Camera trước': '13MP',
                    'CPU': 'MediaTek Helio G91 Ultra',
                    'RAM': '6GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '5030mAh, 33W'
                },
                description: 'Mặt lưng kính sang trọng, màn hình lớn 6.79 inch FHD+ và camera 108MP sắc nét cho học sinh, sinh viên.'
            },

            // ================= OPPO (6 sản phẩm) =================
            {
                name: 'OPPO Find N3 Flip 5G',
                brand: 'OPPO',
                price: 18990000,
                oldPrice: 22990000,
                discount: 17,
                image: 'https://cdn.tgdd.vn/Products/Images/42/302953/oppo-find-n3-vang-dong-thumb-600x600.jpg',
                category: 'phone',
                ram: 12,
                storage: 256,
                rating: 4.8,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': 'Chính 6.8" & Phụ 3.26", AMOLED',
                    'Camera sau': '50MP, 48MP, 32MP',
                    'Camera trước': '32MP',
                    'CPU': 'MediaTek Dimensity 9200 5G',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '4300mAh, 44W'
                },
                description: 'Điện thoại gập thời thượng, màn hình ngoài lớn đa năng, camera Hasselblad chuyên nghiệp.'
            },
            {
                name: 'OPPO Find N3 5G 512GB',
                brand: 'OPPO',
                price: 37990000,
                oldPrice: 44990000,
                discount: 16,
                image: 'https://cdn.tgdd.vn/Products/Images/42/302953/oppo-find-n3-vang-dong-thumb-600x600.jpg',
                category: 'phone',
                ram: 16,
                storage: 512,
                rating: 5,
                hot: true,
                bestSelling: false,
                specs: {
                    'Màn hình': 'Chính 7.82" & Phụ 6.31", AMOLED 120Hz',
                    'Camera sau': '48MP, 64MP Tele 3x, 48MP Hasselblad',
                    'Camera trước': '20MP & 32MP',
                    'CPU': 'Snapdragon 8 Gen 2',
                    'RAM': '16GB',
                    'Bộ nhớ trong': '512GB',
                    'Pin': '4805mAh, 67W SuperVOOC'
                },
                description: 'Đỉnh cao smartphone màn hình gập với nếp gấp tàng hình, cụm camera Hasselblad chất lượng ngang flagship truyền thống.'
            },
            {
                name: 'OPPO Reno12 Pro 5G 512GB',
                brand: 'OPPO',
                price: 16990000,
                oldPrice: 18990000,
                discount: 11,
                image: 'https://cdn.tgdd.vn/Products/Images/42/364791/oppo-find-x9-ultra-cam-thumb-1.jpg',
                category: 'phone',
                ram: 12,
                storage: 512,
                rating: 4.9,
                hot: true,
                bestSelling: false,
                specs: {
                    'Màn hình': '6.7", AMOLED 120Hz cong 4 cạnh',
                    'Camera sau': '50MP OIS, 50MP Tele 2x, 8MP',
                    'Camera trước': '50MP AF',
                    'CPU': 'MediaTek Dimensity 7300-Energy 5G',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '512GB',
                    'Pin': '5000mAh, 80W SuperVOOC'
                },
                description: 'Chuyên gia chân dung AI thế hệ mới với tính năng Xóa vật thể AI, Tách nền thông minh và sạc siêu nhanh 80W.'
            },
            {
                name: 'OPPO Reno12 5G 256GB',
                brand: 'OPPO',
                price: 11990000,
                oldPrice: 12990000,
                discount: 8,
                image: 'https://cdn.tgdd.vn/Products/Images/42/365402/oppo-find-x9s-cam-thumb-1.jpg',
                category: 'phone',
                ram: 12,
                storage: 256,
                rating: 4.8,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.7", AMOLED 120Hz',
                    'Camera sau': '50MP OIS, 8MP, 2MP',
                    'Camera trước': '32MP',
                    'CPU': 'MediaTek Dimensity 7300-Energy 5G',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '5000mAh, 80W SuperVOOC'
                },
                description: 'Thiết kế dòng chảy bạc độc đáo, kháng va đập bền bỉ cùng bộ công cụ nhiếp ảnh OPPO AI thông minh.'
            },
            {
                name: 'OPPO Reno11 F 5G 256GB',
                brand: 'OPPO',
                price: 8490000,
                oldPrice: 8990000,
                discount: 6,
                image: 'https://cdn.tgdd.vn/Products/Images/42/321895/oppo-reno11-f-purple-thumb-600x600.jpg',
                category: 'phone',
                ram: 8,
                storage: 256,
                rating: 4.8,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.7", AMOLED 120Hz',
                    'Camera sau': '64MP, 8MP, 2MP',
                    'Camera trước': '32MP',
                    'CPU': 'MediaTek Dimensity 7050 5G',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '5000mAh, 67W SuperVOOC'
                },
                description: 'Mặt lưng vân kim tuyến lấp lánh, chuẩn kháng nước IP65 và sạc nhanh 67W nạp đầy năng lượng tức thì.'
            },
            {
                name: 'OPPO A38 128GB',
                brand: 'OPPO',
                price: 3990000,
                oldPrice: 4490000,
                discount: 11,
                image: 'https://cdn.tgdd.vn/Products/Images/42/361191/oppo-a6t-tim-thumb.jpg',
                category: 'phone',
                ram: 6,
                storage: 128,
                rating: 4.7,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.56", IPS LCD 90Hz',
                    'Camera sau': '50MP, 2MP',
                    'Camera trước': '5MP',
                    'CPU': 'MediaTek Helio G85',
                    'RAM': '6GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '5000mAh, 33W SuperVOOC'
                },
                description: 'Mẫu smartphone phổ thông bền bỉ với sạc nhanh SuperVOOC 33W, pin lớn 5000mAh và camera AI 50MP.'
            },

            // ================= VIVO (6 sản phẩm) =================
            {
                name: 'Vivo X100 Pro 5G 512GB',
                brand: 'Vivo',
                price: 24990000,
                oldPrice: 27990000,
                discount: 11,
                image: 'https://cdn.tgdd.vn/Products/Images/42/323567/vivo-v30e-nau-thumb-600x600.jpg',
                category: 'phone',
                ram: 16,
                storage: 512,
                rating: 5,
                hot: true,
                bestSelling: false,
                specs: {
                    'Màn hình': '6.78", LTPO AMOLED 120Hz 3000 nits',
                    'Camera sau': 'Bộ 3 camera ZEISS 50MP cảm biến 1 inch',
                    'Camera trước': '32MP',
                    'CPU': 'MediaTek Dimensity 9300',
                    'RAM': '16GB',
                    'Bộ nhớ trong': '512GB',
                    'Pin': '5400mAh, 100W'
                },
                description: 'Đỉnh cao nhiếp ảnh di động với ống kính tele APO ZEISS 50MP, cảm biến 1 inch và viên pin BlueVolt 5400mAh.'
            },
            {
                name: 'Vivo V30 5G 512GB',
                brand: 'Vivo',
                price: 13990000,
                oldPrice: 14990000,
                discount: 7,
                image: 'https://cdn.tgdd.vn/Products/Images/42/363408/vivo-x300-ultra-xanh-thumb-1.jpg',
                category: 'phone',
                ram: 12,
                storage: 512,
                rating: 4.9,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.78", AMOLED 1.5K 120Hz',
                    'Camera sau': '50MP OIS, 50MP Góc rộng (Vòng sáng Aura 3.0)',
                    'Camera trước': '50MP AF',
                    'CPU': 'Snapdragon 7 Gen 3',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '512GB',
                    'Pin': '5000mAh, 80W'
                },
                description: 'Vòng sáng Aura 3.0 chụp chân dung ban đêm lung linh, thiết kế mỏng nhẹ ôm tay nhưng mang viên pin 5000mAh.'
            },
            {
                name: 'Vivo V30e 5G 256GB',
                brand: 'Vivo',
                price: 9490000,
                oldPrice: 10490000,
                discount: 10,
                image: 'https://cdn.tgdd.vn/Products/Images/42/323567/vivo-v30e-nau-thumb-600x600.jpg',
                category: 'phone',
                ram: 12,
                storage: 256,
                rating: 4.8,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.78", AMOLED 120Hz cong 3D',
                    'Camera sau': '50MP Sony IMX882, 8MP',
                    'Camera trước': '32MP',
                    'CPU': 'Snapdragon 6 Gen 1',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '5500mAh, 44W'
                },
                description: 'Cảm biến Sony IMX882 chụp chân dung sắc nét, viên pin khủng 5500mAh mỏng nhất phân khúc.'
            },
            {
                name: 'Vivo V29e 5G 256GB',
                brand: 'Vivo',
                price: 7990000,
                oldPrice: 8990000,
                discount: 11,
                image: 'https://cdn.tgdd.vn/Products/Images/42/357576/vivo-v60-lite-blue-thumbai.jpg',
                category: 'phone',
                ram: 8,
                storage: 256,
                rating: 4.8,
                hot: false,
                bestSelling: false,
                specs: {
                    'Màn hình': '6.67", AMOLED 120Hz',
                    'Camera sau': '64MP OIS, 8MP',
                    'Camera trước': '50MP AF',
                    'CPU': 'Snapdragon 695 5G',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '4800mAh, 44W'
                },
                description: 'Camera selfie 50MP lấy nét tự động theo mắt cùng vòng sáng Aura đổi màu thông minh.'
            },
            {
                name: 'Vivo Y100 256GB',
                brand: 'Vivo',
                price: 6790000,
                oldPrice: 7690000,
                discount: 12,
                image: 'https://cdn.tgdd.vn/Products/Images/42/357862/vivo-x300-pro-den-thumb.jpg',
                category: 'phone',
                ram: 8,
                storage: 256,
                rating: 4.7,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.67", AMOLED 120Hz',
                    'Camera sau': '50MP, 2MP',
                    'Camera trước': '8MP',
                    'CPU': 'Snapdragon 685 8 nhân',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '5000mAh, 80W'
                },
                description: 'Nổi bật với công nghệ sạc siêu tốc 80W, loa kép âm lượng lớn và màn hình AMOLED 120Hz rực rỡ.'
            },
            {
                name: 'Vivo Y18 128GB',
                brand: 'Vivo',
                price: 3690000,
                oldPrice: 4290000,
                discount: 14,
                image: 'https://cdn.tgdd.vn/Products/Images/42/339180/vivo-y39-5g-xanh-thumb.jpg',
                category: 'phone',
                ram: 6,
                storage: 128,
                rating: 4.7,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.56", IPS LCD 90Hz',
                    'Camera sau': '50MP, 0.08MP',
                    'Camera trước': '8MP',
                    'CPU': 'MediaTek Helio G85',
                    'RAM': '6GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '5000mAh, 15W'
                },
                description: 'Điện thoại Vivo giá rẻ dưới 4 triệu sở hữu pin trâu 5000mAh, kháng bụi nước IP54 và bộ nhớ 128GB rộng rãi.'
            },

            // ================= REALME (6 sản phẩm) =================
            {
                name: 'Realme GT 6 5G 512GB',
                brand: 'Realme',
                price: 15990000,
                oldPrice: 17990000,
                discount: 11,
                image: 'https://cdn.tgdd.vn/Products/Images/42/319658/realme-c67-xanh-thumb-600x600.jpg',
                category: 'phone',
                ram: 16,
                storage: 512,
                rating: 4.9,
                hot: true,
                bestSelling: false,
                specs: {
                    'Màn hình': '6.78", LTPO AMOLED 120Hz 6000 nits',
                    'Camera sau': '50MP Sony LYT-808 OIS, 50MP Tele, 8MP',
                    'Camera trước': '32MP',
                    'CPU': 'Snapdragon 8s Gen 3',
                    'RAM': '16GB',
                    'Bộ nhớ trong': '512GB',
                    'Pin': '5500mAh, 120W SuperVOOC'
                },
                description: 'Flagship killer đích thực với màn hình sáng 6000 nits, chip Snapdragon 8s Gen 3 chiến mọi tựa game nặng.'
            },
            {
                name: 'Realme 12 Pro+ 5G 512GB',
                brand: 'Realme',
                price: 11990000,
                oldPrice: 13990000,
                discount: 14,
                image: 'https://cdn.tgdd.vn/Products/Images/42/360344/realme-c85-8gb-128gb-den-thumb.jpg',
                category: 'phone',
                ram: 12,
                storage: 512,
                rating: 4.9,
                hot: true,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.7", AMOLED 120Hz cong 3D',
                    'Camera sau': '50MP OIS, 64MP Tiềm vọng Zoom 3x, 8MP',
                    'Camera trước': '32MP',
                    'CPU': 'Snapdragon 7s Gen 2 5G',
                    'RAM': '12GB',
                    'Bộ nhớ trong': '512GB',
                    'Pin': '5000mAh, 67W'
                },
                description: 'Mặt lưng da sinh học chế tác theo phong cách đồng hồ Thụy Sĩ cao cấp, trang bị ống kính tiềm vọng 64MP.'
            },
            {
                name: 'Realme 12 256GB',
                brand: 'Realme',
                price: 6990000,
                oldPrice: 7990000,
                discount: 13,
                image: 'https://cdn.tgdd.vn/Products/Images/42/357832/realme-c85-pro-tim-thumb.jpg',
                category: 'phone',
                ram: 8,
                storage: 256,
                rating: 4.8,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.67", AMOLED 120Hz 2000 nits',
                    'Camera sau': '50MP Sony LYT-600 OIS, 2MP',
                    'Camera trước': '16MP',
                    'CPU': 'Snapdragon 685 8 nhân',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '5000mAh, 67W SuperVOOC'
                },
                description: 'Camera Sony LYT-600 chống rung OIS kết hợp sạc nhanh 67W và màn hình AMOLED siêu sáng.'
            },
            {
                name: 'Realme 11 Pro 5G 256GB',
                brand: 'Realme',
                price: 8990000,
                oldPrice: 10990000,
                discount: 18,
                image: 'https://cdn.tgdd.vn/Products/Images/42/362760/realme-c85-xanh-thumb.jpg',
                category: 'phone',
                ram: 8,
                storage: 256,
                rating: 4.8,
                hot: false,
                bestSelling: false,
                specs: {
                    'Màn hình': '6.7", AMOLED 120Hz cong tràn viền',
                    'Camera sau': '100MP OIS, 2MP',
                    'Camera trước': '16MP',
                    'CPU': 'MediaTek Dimensity 7050 5G',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '256GB',
                    'Pin': '5000mAh, 67W'
                },
                description: 'Thiết kế mặt lưng da sang trọng bởi cựu nhà thiết kế Gucci, camera 100MP OIS chụp ảnh siêu chi tiết.'
            },
            {
                name: 'Realme C67 128GB',
                brand: 'Realme',
                price: 4590000,
                oldPrice: 5290000,
                discount: 13,
                image: 'https://cdn.tgdd.vn/Products/Images/42/319658/realme-c67-xanh-thumb-600x600.jpg',
                category: 'phone',
                ram: 8,
                storage: 128,
                rating: 4.7,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.72", IPS LCD 90Hz FHD+',
                    'Camera sau': '108MP Zoom 3x, 2MP',
                    'Camera trước': '8MP',
                    'CPU': 'Snapdragon 685 8 nhân',
                    'RAM': '8GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '5000mAh, 33W'
                },
                description: 'Camera 108MP sắc nét nhất tầm giá dưới 5 triệu, loa kép Stereo sống động và chip Snapdragon 685 mượt mà.'
            },
            {
                name: 'Realme C65 128GB',
                brand: 'Realme',
                price: 3690000,
                oldPrice: 4290000,
                discount: 14,
                image: 'https://cdn.tgdd.vn/Products/Images/42/343066/realme-15-5g-hong-thumb.jpg',
                category: 'phone',
                ram: 6,
                storage: 128,
                rating: 4.7,
                hot: false,
                bestSelling: true,
                specs: {
                    'Màn hình': '6.67", IPS LCD 90Hz',
                    'Camera sau': '50MP, 2MP',
                    'Camera trước': '8MP',
                    'CPU': 'MediaTek Helio G85',
                    'RAM': '6GB',
                    'Bộ nhớ trong': '128GB',
                    'Pin': '5000mAh, 45W'
                },
                description: 'Thiết kế siêu mỏng 7.64mm, chứng nhận mượt mà 4 năm TÜV SÜD cùng sạc nhanh 45W vượt trội phân khúc.'
            }
        ];

        // 3. Tạo 20 phụ kiện mẫu (Đủ các danh mục: earphone, charger, cable, powerbank, case, screen-protector, holder)
        const sampleAccessories = [
            {
                name: 'Tai nghe AirPods Pro 2 MagSafe Type-C',
                type: 'earphone',
                brand: 'Apple',
                compatible: 'Apple (iPhone)',
                price: 5790000,
                oldPrice: 6190000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/54/371203/airpods-5-thumb-639246071707969993-600x600.jpg',
                description: 'Chống ồn chủ động gấp 2 lần, âm thanh thích ứng đỉnh cao, hộp sạc MagSafe cổng USB-C tiện lợi.',
                rating: 5
            },
            {
                name: 'Tai nghe Bluetooth Apple AirPods 4',
                type: 'earphone',
                brand: 'Apple',
                compatible: 'Apple (iPhone)',
                price: 3490000,
                oldPrice: 3790000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/54/371206/airpods-5-sac-khong-day-thumb-639246111892574554-600x600.jpg',
                description: 'Thiết kế công thái học mới vừa vặn hơn, trang bị chip H2 mạnh mẽ và âm thanh không gian cá nhân hóa.',
                rating: 4.9
            },
            {
                name: 'Tai nghe Bluetooth Samsung Galaxy Buds3 Pro',
                type: 'earphone',
                brand: 'Samsung',
                compatible: 'Samsung',
                price: 4990000,
                oldPrice: 5490000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/54/344776/tai-nghe-bluetooth-apple-airpods-pro-3-trang-mfhp4-thumb-639177367044323389-600x600.jpg',
                description: 'Âm thanh Hi-Fi 24bit chuẩn phòng thu, chống ồn chủ động ANC thông minh tích hợp Galaxy AI.',
                rating: 4.9
            },
            {
                name: 'Tai nghe Bluetooth Xiaomi Redmi Buds 5 Pro',
                type: 'earphone',
                brand: 'Xiaomi',
                compatible: 'Xiaomi',
                price: 1490000,
                oldPrice: 1990000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/54/367787/tai-nghe-bluetooth-chup-tai-sony-wh1000xm6-imei-thumb2-639155817743796718-600x600.jpg',
                description: 'Chứng nhận âm thanh Hi-Res Audio Wireless, khử tiếng ồn chủ động lên tới 52dB và pin 38 giờ.',
                rating: 4.8
            },
            {
                name: 'Tai nghe Bluetooth OPPO Enco Air3i',
                type: 'earphone',
                brand: 'OPPO',
                compatible: 'OPPO',
                price: 790000,
                oldPrice: 1190000,
                image: 'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?auto=format&fit=crop&w=600&q=80',
                description: 'Thiết kế hộp sạc trong suốt độc đáo, driver Titanium 13.4mm cho âm trầm sống động.',
                rating: 4.7
            },
            {
                name: 'Củ sạc nhanh Type-C 20W Apple Chính Hãng',
                type: 'charger',
                brand: 'Apple',
                compatible: 'Apple (iPhone)',
                price: 520000,
                oldPrice: 690000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/9499/367413/sac-nhanh-type-c-pd-gan-30w-xmobile-dc06-thumb-639148811981384928-600x600.jpg',
                description: 'Sạc nhanh chuẩn Power Delivery chính hãng Apple, tương thích hoàn hảo cho iPhone.',
                rating: 5
            },
            {
                name: 'Củ sạc nhanh Samsung 45W Type-C Kèm Cáp',
                type: 'charger',
                brand: 'Samsung',
                compatible: 'Samsung',
                price: 890000,
                oldPrice: 1190000,
                image: 'https://cdn.tgdd.vn/Products/Images/9499/325099/bo-adapter-sac-kem-cap-type-c-type-c-pd-45w-samsung-ep-t4511xb-600x600.jpg',
                description: 'Công nghệ sạc siêu nhanh Super Fast Charging 2.0 45W chính hãng Samsung cho dòng Galaxy S/Z.',
                rating: 4.9
            },
            {
                name: 'Củ sạc nhanh Anker Nano 3 GaN 30W A2147',
                type: 'charger',
                brand: 'Anker',
                compatible: 'Dùng chung (Apple, Samsung, Xiaomi, OPPO, Vivo, Realme)',
                price: 450000,
                oldPrice: 550000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/9499/358688/adapter-sac-4-cong-type-c-pd-qc3-0-gan-100w-ugreen-robot-uno-x688-45515b-thumb-638981095953266709-600x600.jpg',
                description: 'Công nghệ GaN siêu nhỏ gọn, kiểm soát nhiệt độ ActiveShield 2.0 an toàn tuyệt đối.',
                rating: 4.9
            },
            {
                name: 'Củ sạc đa cổng Baseus GaN5 Pro 65W (2 Type-C + 1 USB)',
                type: 'charger',
                brand: 'Baseus',
                compatible: 'Dùng chung (Apple, Samsung, Xiaomi, OPPO, Vivo, Realme)',
                price: 690000,
                oldPrice: 890000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/9499/367901/xmobile-cs-65w-aw-kem-cap-day-rut-type-c-va-sac-apple-watch-thumb-639161046979377547-600x600.jpg',
                description: 'Sạc cùng lúc 3 thiết bị với công suất 65W chuẩn PD/QC tương thích đa hãng điện thoại.',
                rating: 4.8
            },
            {
                name: 'Cáp sạc Apple Type-C to Type-C Dù 1m Chính Hãng',
                type: 'cable',
                brand: 'Apple',
                compatible: 'Apple (iPhone)',
                price: 530000,
                oldPrice: 650000,
                image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80',
                description: 'Vỏ bện dù siêu bền chống rối, hỗ trợ sạc nhanh lên tới 60W và truyền dữ liệu ổn định cho iPhone.',
                rating: 5
            },
            {
                name: 'Cáp sạc Anker PowerLine III Flow Type-C to Lightning 0.9m',
                type: 'cable',
                brand: 'Anker',
                compatible: 'Apple (iPhone)',
                price: 350000,
                oldPrice: 450000,
                image: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=600&q=80',
                description: 'Chất liệu graphene kết hợp lớp phủ silicone mềm mại, chứng nhận MFi của Apple, chịu uốn gập 25.000 lần.',
                rating: 4.9
            },
            {
                name: 'Cáp sạc nhanh Baseus Crystal Shine Type-C to Type-C 100W 1.2m',
                type: 'cable',
                brand: 'Baseus',
                compatible: 'Dùng chung (Apple, Samsung, Xiaomi, OPPO, Vivo, Realme)',
                price: 160000,
                oldPrice: 220000,
                image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80',
                description: 'Hỗ trợ dòng điện sạc nhanh PD 100W cho các dòng điện thoại Type-C, đầu bọc hợp kim nhôm bền bỉ.',
                rating: 4.8
            },
            {
                name: 'Pin sạc dự phòng Samsung 10.000mAh Sạc nhanh 25W Type-C',
                type: 'powerbank',
                brand: 'Samsung',
                compatible: 'Samsung',
                price: 690000,
                oldPrice: 990000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/57/365424/pin-sac-du-phong-10000mah-type-c-pd-qc-3-0-55w-ugreen-pb727-kem-cap-type-c-thumb-639118142409470588-600x600.jpg',
                description: 'Vỏ ngoài tái chế thân thiện môi trường, 2 cổng Type-C hỗ trợ sạc siêu nhanh 25W hai chiều.',
                rating: 4.9
            },
            {
                name: 'Pin sạc dự phòng MagSafe Anker 321 MagGo 5.000mAh',
                type: 'powerbank',
                brand: 'Anker',
                compatible: 'Apple (iPhone)',
                price: 750000,
                oldPrice: 950000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/57/366170/sac-du-phong-5000mah-magnetic-type-c-pd-22-5w-xiaomi-ultrathin-mdy-20-eb-thumb1.-639124585390156468-600x600.jpg',
                description: 'Hít từ tính MagSafe siêu chắc chắn cho iPhone 12/13/14/15/16 series, thiết kế nằm gọn trong lòng bàn tay.',
                rating: 4.8
            },
            {
                name: 'Pin sạc dự phòng Xiaomi Redmi 20.000mAh Sạc nhanh 18W',
                type: 'powerbank',
                brand: 'Xiaomi',
                compatible: 'Xiaomi',
                price: 490000,
                oldPrice: 650000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/57/364794/sac-du-phong-polymer-10000mah-khong-day-type-c-45w-xmobile-jp387-pro-thumb-639138467326469446-600x600.jpg',
                description: 'Dung lượng khủng 20.000mAh sạc được 4-5 lần cho điện thoại, lõi pin Polymer an toàn chống cháy nổ.',
                rating: 4.8
            },
            {
                name: 'Ốp lưng MagSafe iPhone 15 Pro Max Nhựa trong Apple Chính Hãng',
                type: 'case',
                brand: 'Apple',
                compatible: 'Apple (iPhone 15 Pro Max)',
                price: 1190000,
                oldPrice: 1490000,
                image: 'https://cdn.tgdd.vn/Products/Images/60/371055/op-lung-magnetic-iphone-18-pro-pc-tpu-skinarma-co-nut-camera-control-magma-3%20(1)-600x600.jpg',
                description: 'Chất liệu polycarbonate quang học chống ố vàng, vòng nam châm MagSafe tự động căn chỉnh chuẩn xác.',
                rating: 4.9
            },
            {
                name: 'Ốp lưng chống sốc Samsung Galaxy S24 Ultra Spigen Ultra Hybrid',
                type: 'case',
                brand: 'Spigen',
                compatible: 'Samsung (Galaxy S24 Ultra)',
                price: 650000,
                oldPrice: 790000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/60/370639/op-lung-magnetic-iphone-18-pro-pc-tpu-jinya-xpro-120926-011134-593-600x600.jpg',
                description: 'Công nghệ đệm khí Air Cushion chống va đập chuẩn quân đội Mỹ, khoe trọn màu sắc nguyên bản của máy.',
                rating: 4.9
            },
            {
                name: 'Ốp lưng MagSafe iPhone 16 Pro Max Silicone Cao Cấp',
                type: 'case',
                brand: 'Apple',
                compatible: 'Apple (iPhone 16 Pro Max)',
                price: 1290000,
                oldPrice: 1490000,
                image: 'https://cdnv2.tgdd.vn/mwg-static/tgdd/Products/Images/60/369923/op-lung-iphone-18-pro-max-vong-magnetic-xoay-360-co-button-control-jc-pc-tpu-kl5320-ava-060826-065725-173-600x600.jpg',
                description: 'Bề mặt silicone êm ái, lớp lót microfiber bảo vệ máy và hỗ trợ mượt mà nút Điều khiển Camera mới.',
                rating: 5
            },
            {
                name: 'Miếng dán kính cường lực iPhone 15 Pro Max JCPAL Full Màn Hình',
                type: 'screen-protector',
                brand: 'JCPAL',
                compatible: 'Apple (iPhone 15 Pro Max)',
                price: 390000,
                oldPrice: 490000,
                image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80',
                description: 'Độ cứng 9H chống trầy xước vượt trội, phủ lớp chống bám vân tay và giữ nguyên độ nhạy cảm ứng.',
                rating: 4.8
            },
            {
                name: 'Giá đỡ điện thoại hợp kim nhôm xoay 360 độ Ugreen',
                type: 'holder',
                brand: 'Ugreen',
                compatible: 'Dùng chung (Apple, Samsung, Xiaomi, OPPO, Vivo, Realme)',
                price: 290000,
                oldPrice: 390000,
                image: 'https://images.unsplash.com/photo-1586776977607-310e9c725c37?auto=format&fit=crop&w=600&q=80',
                description: 'Khung hợp kim nhôm nguyên khối chắc chắn, đệm silicone chống trượt, gập gọn tiện lợi mang theo.',
                rating: 4.8
            }
        ];

        const createdProducts = [];
        for (const p of sampleProducts) {
            const [prod, created] = await Product.findOrCreate({
                where: { name: p.name },
                defaults: p
            });
            if (!created && prod.image !== p.image) {
                await prod.update({ image: p.image });
            }
            createdProducts.push(prod);
        }

        for (const a of sampleAccessories) {
            const [acc, created] = await Accessory.findOrCreate({
                where: { name: a.name },
                defaults: a
            });
            if (!created) {
                const updates = {};
                if (acc.image !== a.image) updates.image = a.image;
                if (!acc.brand || acc.brand === 'Chính hãng') updates.brand = a.brand;
                if (!acc.compatible || acc.compatible === 'iPhone, Samsung, Xiaomi, OPPO') updates.compatible = a.compatible;
                if (Object.keys(updates).length > 0) await acc.update(updates);
            }
        }

        // 4. Tạo cài đặt mặc định
        const defaultSettings = [
            { key: 'websiteName', value: 'Thế Giới Di Động' },
            { key: 'hotline', value: '1800.6789' },
            { key: 'email', value: 'info@thegioididong.com' },
            { key: 'address', value: '123 Đường ABC, Quận 1, TP.HCM' }
        ];

        for (const s of defaultSettings) {
            await Setting.findOrCreate({
                where: { key: s.key },
                defaults: s
            });
        }

        // ==========================================
        // 5. CÁ NHÂN HÓA NGƯỜNG DÙNG (Personalization Seed)
        // ==========================================
        if (UserAddress && user) {
            await UserAddress.findOrCreate({
                where: { userId: user.id, streetAddress: '77 Nguyễn Huệ' },
                defaults: {
                    userId: user.id,
                    receiverName: 'Nguyễn Văn A',
                    receiverPhone: '0987654321',
                    province: 'TP. Hồ Chí Minh',
                    district: 'Quận 1',
                    ward: 'Phường Bến Nghé',
                    streetAddress: '77 Nguyễn Huệ',
                    addressType: 'home',
                    isDefault: true
                }
            });

            await UserAddress.findOrCreate({
                where: { userId: user.id, streetAddress: 'Tòa nhà Bitexco, 2 Hải Triều' },
                defaults: {
                    userId: user.id,
                    receiverName: 'Nguyễn Văn A (Cơ quan)',
                    receiverPhone: '0987654321',
                    province: 'TP. Hồ Chí Minh',
                    district: 'Quận 1',
                    ward: 'Phường Bến Nghé',
                    streetAddress: 'Tòa nhà Bitexco, 2 Hải Triều',
                    addressType: 'office',
                    isDefault: false
                }
            });
        }

        if (UserWishlist && user && createdProducts.length > 0) {
            await UserWishlist.findOrCreate({
                where: { userId: user.id, productId: createdProducts[0].id },
                defaults: {
                    userId: user.id,
                    productId: createdProducts[0].id
                }
            });
        }

        if (UserBrowsingHistory && user && createdProducts.length > 1) {
            await UserBrowsingHistory.findOrCreate({
                where: { userId: user.id, productId: createdProducts[1].id },
                defaults: {
                    userId: user.id,
                    productId: createdProducts[1].id,
                    viewCount: 3,
                    lastViewedAt: new Date()
                }
            });
        }

        if (UserPreference && user) {
            await UserPreference.findOrCreate({
                where: { userId: user.id },
                defaults: {
                    userId: user.id,
                    favoriteBrands: ['Apple', 'Samsung'],
                    minBudget: 15000000,
                    maxBudget: 35000000,
                    themeMode: 'light',
                    receivePromotions: true
                }
            });
        }

        if (UserNotification && user) {
            await UserNotification.findOrCreate({
                where: { userId: user.id, title: 'Chào mừng thành viên mới!' },
                defaults: {
                    userId: user.id,
                    title: 'Chào mừng thành viên mới!',
                    content: 'Chào mừng bạn đến với Thế Giới Di Động. Bạn nhận được ưu đãi giảm giá 5% cho đơn hàng đầu tiên!',
                    type: 'system',
                    isRead: false,
                    link: '/pages/sanpham.html'
                }
            });

            await UserNotification.findOrCreate({
                where: { userId: user.id, title: 'iPhone 15 Pro Max đang có giá sốc' },
                defaults: {
                    userId: user.id,
                    title: 'iPhone 15 Pro Max đang có giá sốc',
                    content: 'Sản phẩm bạn đang theo dõi trong Danh sách yêu thích vừa giảm giá 14% hôm nay.',
                    type: 'promotion',
                    isRead: false,
                    link: '/pages/chitiet.html?id=1'
                }
            });
        }

        const totalProducts = await Product.count();
        const totalAccessories = await Accessory.count();
        console.log(`✅ Đã nạp thành công ${createdProducts.length} điện thoại mẫu và ${sampleAccessories.length} phụ kiện mẫu!`);
        console.log(`📊 Tổng số trong MySQL hiện tại: ${totalProducts} điện thoại | ${totalAccessories} phụ kiện.`);
    }
};
