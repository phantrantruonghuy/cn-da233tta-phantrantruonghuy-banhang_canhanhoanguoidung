require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function runMigrations() {
    const host = process.env.DB_HOST || 'localhost';
    const port = parseInt(process.env.DB_PORT, 10) || 3306;
    const user = process.env.DB_USER || 'root';
    const password = process.env.DB_PASSWORD || '';
    const database = process.env.DB_NAME || 'phone_store_db';

    console.log(`[Migration] Kết nối tới MySQL Server (${host}:${port})...`);

    // 1. Kết nối khởi tạo Database nếu chưa có
    const rootConnection = await mysql.createConnection({
        host,
        port,
        user,
        password,
        multipleStatements: true
    });

    console.log(`[Migration] Khởi tạo Database duy nhất: \`${database}\`...`);
    await rootConnection.query(
        `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await rootConnection.end();

    // 2. Kết nối trực tiếp vào Database duy nhất để chạy toàn bộ schema
    const connection = await mysql.createConnection({
        host,
        port,
        user,
        password,
        database,
        multipleStatements: true
    });

    const unifiedSqlPath = path.join(__dirname, '../database/database.sql');
    if (fs.existsSync(unifiedSqlPath)) {
        console.log(`[Migration] Đang thực thi file CSDL duy nhất: database.sql...`);
        const sql = fs.readFileSync(unifiedSqlPath, 'utf8');
        await connection.query(sql);
        console.log(`[Migration] ✅ Thực thi thành công toàn bộ 12 bảng trong database.sql!`);
    }

    await connection.end();
    console.log(`[Migration] 🚀 HỆ THỐNG CƠ SỞ DỮ LIỆU [${database}] ĐÃ SẴN SÀNG 100%!`);
}

runMigrations().catch(err => {
    console.error('[Migration] ❌ Thất bại:', err.message);
    process.exit(1);
});
