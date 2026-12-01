const multer = require('multer');
const path = require('path');
const fs = require('fs');
const config = require('../config/app.config');
const { MESSAGES } = require('../constants');

// Đảm bảo thư mục upload tồn tại
// Tên thư mục bắt đầu bằng dấu chấm: Live Server (VS Code) luôn bỏ qua thư mục ẩn,
// tránh việc trang admin bị tự động reload mỗi khi ảnh được ghi lên server.
const uploadDir = path.resolve(__dirname, '..', '.uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `img-${uniqueSuffix}${ext}`);
    }
});

const ALLOWED_IMAGE_EXTS = new Set(['.jpeg', '.jpg', '.png', '.webp', '.gif', '.svg']);
const ALLOWED_IMAGE_MIMES = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml'
]);

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();

    if (ALLOWED_IMAGE_EXTS.has(ext) && ALLOWED_IMAGE_MIMES.has(mime)) {
        cb(null, true);
    } else {
        cb(new Error(MESSAGES.UPLOAD.INVALID_TYPE), false);
    }
};

const upload = multer({
    storage,
    limits: { fileSize: config.MAX_FILE_SIZE },
    fileFilter
});

module.exports = upload;
