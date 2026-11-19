const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');
const { ORDER_STATUS, QR_PAYMENT_METHODS, QR_PAYMENT_TIMEOUT_MS } = require('../constants');

const Order = sequelize.define('Order', {
    id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
    },
    code: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
        field: 'order_code'
    },
    userId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: 'user_id'
    },
    customerName: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'customer_name'
    },
    customerPhone: {
        type: DataTypes.STRING(20),
        allowNull: false,
        field: 'customer_phone'
    },
    customerEmail: {
        type: DataTypes.STRING(100),
        allowNull: true,
        field: 'customer_email'
    },
    customerAddress: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'shipping_address'
    },
    paymentMethod: {
        type: DataTypes.ENUM('cod', 'banking', 'momo', 'card', 'vnpay', 'zalopay'),
        defaultValue: 'cod',
        field: 'payment_method'
    },
    paymentStatus: {
        type: DataTypes.ENUM('unpaid', 'paid', 'refunded'),
        defaultValue: 'unpaid',
        field: 'payment_status'
    },
    status: {
        type: DataTypes.ENUM(
            ORDER_STATUS.PENDING,
            ORDER_STATUS.PROCESSING,
            ORDER_STATUS.SHIPPING,
            ORDER_STATUS.COMPLETED,
            ORDER_STATUS.CANCELLED
        ),
        defaultValue: ORDER_STATUS.PENDING,
        field: 'order_status'
    },
    note: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'notes'
    },
    subtotal: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        field: 'total_amount'
    },
    shippingFee: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0,
        field: 'shipping_fee'
    },
    discount: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0,
        field: 'discount_amount'
    },
    total: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        field: 'final_amount'
    }
}, {
    tableName: 'orders',
    timestamps: true,
    underscored: true
});

Order.prototype.toJSON = function () {
    const values = { ...this.get() };
    values.subtotal = Number(values.subtotal || 0);
    values.shippingFee = Number(values.shippingFee || 0);
    values.discount = Number(values.discount || 0);
    values.total = Number(values.total || 0);
    values.customer = {
        name: values.customerName || '',
        phone: values.customerPhone || '',
        email: values.customerEmail || '',
        address: values.customerAddress || ''
    };
    const isQrPayment = QR_PAYMENT_METHODS.includes(String(values.paymentMethod || '').toLowerCase());
    const createdTime = values.createdAt ? new Date(values.createdAt).getTime() : null;
    const expiresAt = isQrPayment && createdTime && !Number.isNaN(createdTime)
        ? new Date(createdTime + QR_PAYMENT_TIMEOUT_MS).toISOString()
        : null;
    const isAwaitingPayment = isQrPayment && values.status === ORDER_STATUS.PENDING && values.paymentStatus === 'unpaid';
    const remainingMs = isAwaitingPayment && expiresAt ? Math.max(0, new Date(expiresAt).getTime() - Date.now()) : 0;
    values.paymentInfo = {
        isQrPayment,
        isPaid: values.paymentStatus === 'paid',
        expiresAt,
        remainingSeconds: Math.ceil(remainingMs / 1000),
        isExpired: Boolean(isAwaitingPayment && expiresAt && Date.now() > new Date(expiresAt).getTime())
    };
    if (Array.isArray(values.items)) {
        values.items = values.items.map(item => (typeof item.toJSON === 'function' ? item.toJSON() : item));
    }
    return values;
};

module.exports = Order;
