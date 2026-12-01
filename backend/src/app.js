const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const config = require('./config/app.config');
const routes = require('./routes');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');

const app = express();

// Security Middlewares
app.use(helmet({ crossOriginResourcePolicy: false }));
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

// Root & Health check
app.get('/', (req, res) => {
    res.json({
        message: 'Phone Store Backend API is running',
        docs: '/api/health',
        environment: config.NODE_ENV
    });
});

// Mount Master API Router
app.use('/api', routes);

// Centralized Error Handling Middlewares (Rule 8)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
