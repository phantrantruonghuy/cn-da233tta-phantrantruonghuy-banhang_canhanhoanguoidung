const sequelize = require('../config/db.config');
const User = require('./user.model');
const Product = require('./product.model');
const Accessory = require('./accessory.model');
const Order = require('./order.model');
const OrderItem = require('./orderItem.model');
const Review = require('./review.model');
const Setting = require('./setting.model');

// Personalization Models
const UserAddress = require('./userAddress.model');
const UserWishlist = require('./userWishlist.model');
const UserBrowsingHistory = require('./userBrowsingHistory.model');
const UserPreference = require('./userPreference.model');
const UserNotification = require('./userNotification.model');
const CartItem = require('./cartItem.model');

// =====================================================================
// MODEL ASSOCIATIONS
// =====================================================================

// User Cart
User.hasMany(CartItem, { foreignKey: 'userId', as: 'cartItems', onDelete: 'CASCADE' });
CartItem.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Product.hasMany(CartItem, { foreignKey: 'productId', as: 'inCarts', onDelete: 'CASCADE' });
CartItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// Orders & Items
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items', onDelete: 'CASCADE' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId' });

// Reviews & Products / Users
Product.hasMany(Review, { foreignKey: 'productId', as: 'reviews', onDelete: 'CASCADE' });
Review.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

User.hasMany(Review, { foreignKey: 'userId', as: 'reviews', onDelete: 'SET NULL' });
Review.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Users & Orders
User.hasMany(Order, { foreignKey: 'userId', as: 'orders' });
Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// User Personalization: Addresses (1 User - N Addresses)
User.hasMany(UserAddress, { foreignKey: 'userId', as: 'addresses', onDelete: 'CASCADE' });
UserAddress.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// User Personalization: Wishlist (N Users - N Products via UserWishlist)
User.hasMany(UserWishlist, { foreignKey: 'userId', as: 'wishlistItems', onDelete: 'CASCADE' });
UserWishlist.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Product.hasMany(UserWishlist, { foreignKey: 'productId', as: 'wishlistedBy', onDelete: 'CASCADE' });
UserWishlist.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// User Personalization: Browsing History
User.hasMany(UserBrowsingHistory, { foreignKey: 'userId', as: 'browsingHistories', onDelete: 'CASCADE' });
UserBrowsingHistory.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Product.hasMany(UserBrowsingHistory, { foreignKey: 'productId', as: 'browsedBy', onDelete: 'CASCADE' });
UserBrowsingHistory.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// User Personalization: Preferences (1 User - 1 Preference)
User.hasOne(UserPreference, { foreignKey: 'userId', as: 'preference', onDelete: 'CASCADE' });
UserPreference.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// User Personalization: Notifications (1 User - N Notifications)
User.hasMany(UserNotification, { foreignKey: 'userId', as: 'notifications', onDelete: 'CASCADE' });
UserNotification.belongsTo(User, { foreignKey: 'userId', as: 'user' });

module.exports = {
    sequelize,
    User,
    Product,
    Accessory,
    Order,
    OrderItem,
    Review,
    Setting,
    UserAddress,
    UserWishlist,
    UserBrowsingHistory,
    UserPreference,
    UserNotification,
    CartItem
};
