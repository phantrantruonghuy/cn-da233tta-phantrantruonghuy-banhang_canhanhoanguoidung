const app = require('./app');
const config = require('./config/app.config');
const { sequelize } = require('./models');
const notificationEventService = require('./services/notification-event.service');

const startServer = async () => {
    try {
        // Kiểm tra kết nối cơ sở dữ liệu MySQL
        await sequelize.authenticate();
        console.log('✅ Đã kết nối thành công tới cơ sở dữ liệu MySQL.');

        // Tự động đồng bộ cấu trúc bảng nếu ở môi trường development
        if (config.NODE_ENV === 'development') {
            await sequelize.sync({ alter: false });
            console.log('✅ Đã đồng bộ các bảng dữ liệu MySQL.');
        }

        const server = app.listen(config.PORT, () => {
            console.log(`🚀 Server Backend & Website đang chạy tại http://${config.HOST}:${config.PORT}`);
            console.log(`🌐 URL Website dự án: ${config.PUBLIC_WEBSITE_URL}`);
            console.log(`💳 SePay Webhook URL: ${config.PUBLIC_WEBSITE_URL}/api/orders/webhook/sepay`);
            console.log(`📌 API Health check: http://${config.HOST}:${config.PORT}/api/health`);
        });

        // Xử lý đóng server an toàn khi nhận tín hiệu kết thúc
        const handleShutdown = async (signal) => {
            console.log(`\n🛑 Nhận tín hiệu ${signal}. Đang đóng server an toàn...`);
            notificationEventService.closeAll();
            server.close(async () => {
                await sequelize.close();
                console.log('👋 Đã đóng kết nối MySQL và kết thúc tiến trình.');
                process.exit(0);
            });
        };

        process.on('SIGTERM', () => handleShutdown('SIGTERM'));
        process.on('SIGINT', () => handleShutdown('SIGINT'));

    } catch (error) {
        console.error('❌ Không thể khởi động server hoặc kết nối MySQL thất bại:');
        console.error(error.message);
        console.log('\n💡 Lưu ý: Hãy đảm bảo dịch vụ MySQL (XAMPP / MySQL Workbench / Docker) đang chạy và thông tin trong .env là chính xác.');
    }
};

startServer();
