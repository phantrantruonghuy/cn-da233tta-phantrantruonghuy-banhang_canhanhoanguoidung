const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const config = require('./config/app.config');
const routes = require('./routes');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');

const app = express();
const frontendDir = path.resolve(__dirname, '../../frontend');
const hasFrontendIndex = fs.existsSync(path.join(frontendDir, 'index.html'));

// Security Middlewares (cho phép CDN & inline scripts khi phục vụ giao diện frontend qua cùng domain/tunnel)
app.use(helmet({
    crossOriginResourcePolicy: false,
    contentSecurityPolicy: false
}));
app.use(cors({
    origin: config.CLIENT_URL,
    credentials: true
}));

// HTTP Request Logger
if (config.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
}

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static Files (Uploads & Public)
app.use('/uploads', express.static(path.resolve(__dirname, '.uploads'), {
    setHeaders: (res, filePath) => {
        if (String(filePath).toLowerCase().endsWith('.svg')) {
            res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
            res.setHeader('X-Content-Type-Options', 'nosniff');
        }
    }
}));
app.use('/public', express.static(path.resolve(__dirname, 'public')));

// Mount Master API Router
app.use('/api', routes);

// Phục vụ giao diện Website (frontend/) ngay trên cổng Backend để dùng chung 1 URL HTTPS khi public/tunnel cho SePay
if (hasFrontendIndex) {
    // Chặn tuyệt đối truy cập các file nhạy cảm hoặc thư mục backend lồng bên trong frontend (nếu có)
    app.use((req, res, next) => {
        const p = String(req.path || '').toLowerCase();
        if (p === '/backend' || p.startsWith('/backend/') || p.includes('/.env') || p.includes('/.git')) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài nguyên' });
        }
        return next();
    });
    app.use(express.static(frontendDir, { dotfiles: 'ignore' }));
    app.get('/', (req, res) => {
        res.sendFile(path.join(frontendDir, 'index.html'));
    });
} else {
    app.get('/', (req, res) => {
        res.json({
            message: 'Phone Store Backend API is running',
            docs: '/api/health',
            environment: config.NODE_ENV
        });
    });
}

// Centralized Error Handling Middlewares (Rule 8)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
