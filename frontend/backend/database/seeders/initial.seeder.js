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

        // 2. Tạo sản phẩm mẫu
        const sampleProducts = [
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
                name: 'Xiaomi 14 Ultra 5G 512GB',
                brand: 'Xiaomi',
                price: 25990000,
                oldPrice: 29990000,
                discount: 13,
                image: 'https://cdn.tgdd.vn/Products/Images/42/322096/xiaomi-14-ultra-white-thumb-600x600.jpg',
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
                name: 'OPPO Find N3 Flip 5G',
                brand: 'OPPO',
                price: 18990000,
                oldPrice: 22990000,
                discount: 17,
                image: 'https://cdn.tgdd.vn/Products/Images/42/313499/oppo-find-n3-flip-hong-thumb-600x600.jpg',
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
            }
        ];

        const createdProducts = [];
        for (const p of sampleProducts) {
            const [prod] = await Product.findOrCreate({
                where: { name: p.name },
                defaults: p
            });
            createdProducts.push(prod);
        }

        // 3. Tạo phụ kiện mẫu
        const sampleAccessories = [
            {
                name: 'Tai nghe AirPods Pro 2 MagSafe',
                type: 'headphone',
                price: 5790000,
                oldPrice: 6190000,
                image: 'https://cdn.tgdd.vn/Products/Images/54/289781/airpods-pro-2-magsafe-charge-apple-thumb-600x600.jpg',
                description: 'Chống ồn chủ động gấp 2 lần, âm thanh thích ứng đỉnh cao.',
                rating: 5
            },
            {
                name: 'Củ sạc nhanh Type-C 20W Apple',
                type: 'charger',
                price: 520000,
                image: 'https://cdn.tgdd.vn/Products/Images/9499/230315/adapter-sac-type-c-20w-dung-cho-apple-tgdd-1-600x600.jpg',
                description: 'Sạc nhanh chuẩn Power Delivery, an toàn cho pin điện thoại.',
                rating: 5
            }
        ];

        for (const a of sampleAccessories) {
            await Accessory.findOrCreate({
                where: { name: a.name },
                defaults: a
            });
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
        // 5. CÁ NHÂN HÓA NGƯỜI DÙNG (Personalization Seed)
        // ==========================================
        if (UserAddress && user) {
            // Sổ địa chỉ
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

        // Danh sách yêu thích mẫu
        if (UserWishlist && user && createdProducts.length > 0) {
            await UserWishlist.findOrCreate({
                where: { userId: user.id, productId: createdProducts[0].id },
                defaults: {
                    userId: user.id,
                    productId: createdProducts[0].id
                }
            });
        }

        // Lịch sử xem sản phẩm mẫu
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

        // Thiết lập sở thích cá nhân mẫu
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

        // Hộp thư thông báo cá nhân hóa mẫu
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

        console.log('✅ Đã nạp dữ liệu mẫu và dữ liệu cá nhân hóa vào MySQL thành công!');
    }
};
