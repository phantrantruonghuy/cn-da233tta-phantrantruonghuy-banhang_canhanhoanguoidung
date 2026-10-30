/**
 * HTTP Client Module
 * Chuẩn hóa các yêu cầu HTTP (GET, POST, PUT, PATCH, DELETE) tới Backend Node.js REST API
 * Tự động gắn JWT Bearer Token, kiểm soát Timeout và xử lý lỗi mạng
 */
class HttpClient {
    constructor(config = (typeof API_CONFIG !== 'undefined' ? API_CONFIG : {})) {
        this.baseURL = config.BASE_URL || 'http://localhost:5000/api';
        this.timeout = config.TIMEOUT || 15000;
        this.tokenKey = config.TOKEN_KEY || 'auth_token';
        this.adminTokenKey = config.ADMIN_TOKEN_KEY || 'admin_token';
    }

    /**
     * Lấy JWT Token (ưu tiên token admin nếu đang ở trang admin, hoặc user token)
     */
    getToken() {
        const isAdmin = typeof window !== 'undefined' && 
            (window.location.pathname.includes('/admin/') || window.location.pathname.includes('\\admin\\'));
        
        if (isAdmin) {
            return sessionStorage.getItem(this.adminTokenKey) || localStorage.getItem(this.adminTokenKey);
        }
        return localStorage.getItem(this.tokenKey) || sessionStorage.getItem(this.tokenKey);
    }

    /**
     * Tạo headers chuẩn cho request
     */
    getHeaders(customHeaders = {}) {
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            ...customHeaders
        };

        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        return headers;
    }

    /**
     * Thực thi HTTP Request với Fetch API
     */
    async request(endpoint, options = {}) {
        const url = endpoint.startsWith('http') ? endpoint : `${this.baseURL}${endpoint}`;

        const config = {
            method: options.method || 'GET',
            headers: this.getHeaders(options.headers),
            ...options
        };

        if (options.body && typeof options.body === 'object') {
            config.body = JSON.stringify(options.body);
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);
        config.signal = controller.signal;

        try {
            const response = await fetch(url, config);
            clearTimeout(timeoutId);

            let data;
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                data = await response.json();
            } else {
                data = { message: await response.text() };
            }

            if (!response.ok) {
                const error = new Error(data.message || `Lỗi máy chủ (${response.status})`);
                error.status = response.status;
                error.data = data;
                throw error;
            }

            return data;
        } catch (error) {
            clearTimeout(timeoutId);
            if (error.name === 'AbortError') {
                const timeoutErr = new Error('Yêu cầu tới Server bị quá thời gian chờ (Timeout). Vui lòng thử lại!');
                timeoutErr.status = 408;
                throw timeoutErr;
            }
            throw error;
        }
    }

    /**
     * GET Request kèm query parameters
     */
    get(endpoint, params = {}) {
        let queryString = '';
        if (params && Object.keys(params).length > 0) {
            const searchParams = new URLSearchParams();
            Object.entries(params).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    searchParams.append(key, val);
                }
            });
            const qs = searchParams.toString();
            if (qs) {
                queryString = (endpoint.includes('?') ? '&' : '?') + qs;
            }
        }
        return this.request(`${endpoint}${queryString}`, { method: 'GET' });
    }

    /**
     * POST Request
     */
    post(endpoint, body = {}) {
        return this.request(endpoint, { method: 'POST', body });
    }

    /**
     * PUT Request
     */
    put(endpoint, body = {}) {
        return this.request(endpoint, { method: 'PUT', body });
    }

    /**
     * PATCH Request
     */
    patch(endpoint, body = {}) {
        return this.request(endpoint, { method: 'PATCH', body });
    }

    /**
     * DELETE Request
     */
    delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
}

// Global instance
const httpClient = new HttpClient();
if (typeof window !== 'undefined') {
    window.httpClient = httpClient;
    window.HttpClient = HttpClient;
}
