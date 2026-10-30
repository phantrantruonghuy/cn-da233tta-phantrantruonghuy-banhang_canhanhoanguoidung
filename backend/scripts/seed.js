const models = require('../src/models');
const seeder = require('../database/seeders/initial.seeder');

const runSeed = async () => {
    try {
        await models.sequelize.authenticate();
        console.log('✅ Đã kết nối MySQL.');

        await models.sequelize.sync({ alter: false });
        await seeder.run(models);

        console.log('🚀 Quá trình Seeding hoàn tất.');
        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi Seeding:', error.message);
        process.exit(1);
    }
};

runSeed();
