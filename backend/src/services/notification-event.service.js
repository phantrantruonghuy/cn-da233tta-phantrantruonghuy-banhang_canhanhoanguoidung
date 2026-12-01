const { EventEmitter } = require('events');

/**
 * Trung tâm phát sự kiện & Server-Sent Events (SSE) real-time cho trang Quản trị Admin
 * Không phụ thuộc trực tiếp vào kết nối DB để tránh side-effect trong unit tests.
 */
class NotificationEventService extends EventEmitter {
    constructor() {
        super();
        this.adminClients = new Set();
        this.setMaxListeners(100);
    }

    /**
     * Đăng ký 1 kết nối SSE từ trang Quản trị Admin
     */
    addAdminClient(res, adminInfo = {}) {
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        if (typeof res.flushHeaders === 'function') {
            res.flushHeaders();
        }

        const client = {
            res,
            adminId: adminInfo.id || null,
            connectedAt: Date.now()
        };

        this.adminClients.add(client);

        this._writeSse(res, 'connected', {
            connected: true,
            timestamp: new Date().toISOString()
        });

        const heartbeat = setInterval(() => {
            try {
                res.write(': keep-alive\n\n');
            } catch (err) {
                this._removeClient(client, heartbeat);
            }
        }, 25000);

        if (typeof heartbeat.unref === 'function') {
            heartbeat.unref();
        }

        client.heartbeat = heartbeat;

        res.on('close', () => {
            this._removeClient(client, heartbeat);
        });

        return client;
    }

    _removeClient(client, heartbeat) {
        if (heartbeat) clearInterval(heartbeat);
        if (client && client.heartbeat) clearInterval(client.heartbeat);
        this.adminClients.delete(client);
    }

    _writeSse(res, eventName, data) {
        const payload = JSON.stringify({
            type: eventName,
            timestamp: new Date().toISOString(),
            ...(data || {})
        });
        res.write(`event: ${eventName}\n`);
        res.write(`data: ${payload}\n\n`);
    }

    /**
     * Phát sự kiện tới toàn bộ trình duyệt Admin đang mở (SSE)
     * Các loại sự kiện: 'order_created', 'payment_confirmed', 'payment_warning', 'order_cancelled', 'order_updated'
     */
    emitAdminEvent(eventName, payload = {}) {
        const enriched = {
            type: eventName,
            timestamp: new Date().toISOString(),
            ...payload
        };

        this.emit(eventName, enriched);
        this.emit('admin_event', enriched);

        for (const client of Array.from(this.adminClients)) {
            try {
                this._writeSse(client.res, eventName, payload);
            } catch (err) {
                this._removeClient(client, client.heartbeat);
            }
        }
    }

    getClientCount() {
        return this.adminClients.size;
    }

    closeAll() {
        for (const client of Array.from(this.adminClients)) {
            this._removeClient(client, client.heartbeat);
            try {
                client.res.end();
            } catch (err) {
                // Bỏ qua lỗi khi đóng socket đã ngắt
            }
        }
    }
}

module.exports = new NotificationEventService();
