/**
 * Application Constants
 */
const ROLES = {
    ADMIN: 'admin',
    USER: 'user'
};

const ORDER_STATUS = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    SHIPPING: 'shipping',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled'
};

const HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    INTERNAL_SERVER_ERROR: 500
};

const MESSAGES = {
    AUTH: {
        REGISTER_SUCCESS: 'Đăng ký tài khoản thành công',
        LOGIN_SUCCESS: 'Đăng nhập thành công',
        INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu không chính xác',
        EMAIL_EXISTS: 'Email này đã được sử dụng',
        PHONE_EXISTS: 'Số điện thoại này đã được sử dụng',
        UNAUTHORIZED: 'Vui lòng đăng nhập để tiếp tục',
        FORBIDDEN: 'Bạn không có quyền truy cập chức năng này'
    },
    PRODUCT: {
        NOT_FOUND: 'Không tìm thấy sản phẩm',
        CREATE_SUCCESS: 'Thêm sản phẩm mới thành công',
        UPDATE_SUCCESS: 'Cập nhật thông tin sản phẩm thành công',
        DELETE_SUCCESS: 'Xóa sản phẩm thành công'
    },
    ORDER: {
        CREATE_SUCCESS: 'Đặt hàng thành công',
        NOT_FOUND: 'Không tìm thấy thông tin đơn hàng',
        UPDATE_STATUS_SUCCESS: 'Cập nhật trạng thái đơn hàng thành công'
    },
    REVIEW: {
        CREATE_SUCCESS: 'Gửi đánh giá thành công. Đánh giá sẽ được hiển thị sau khi duyệt',
        APPROVE_SUCCESS: 'Đã duyệt đánh giá',
        DELETE_SUCCESS: 'Đã xóa đánh giá'
    },
    UPLOAD: {
        SUCCESS: 'Upload hình ảnh thành công',
        NO_FILE: 'Vui lòng chọn file hình ảnh',
        INVALID_TYPE: 'Chỉ chấp nhận các định dạng ảnh: JPEG, JPG, PNG, WEBP'
    }
};

module.exports = {
    ROLES,
    ORDER_STATUS,
    HTTP_STATUS,
    MESSAGES
};
