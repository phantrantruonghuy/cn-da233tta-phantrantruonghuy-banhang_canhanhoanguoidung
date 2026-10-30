const { sendSuccess, sendError } = require('../utils/response.util');
const { HTTP_STATUS, MESSAGES } = require('../constants');

class UploadController {
    uploadSingle(req, res, next) {
        try {
            if (!req.file) {
                return sendError(res, MESSAGES.UPLOAD.NO_FILE, HTTP_STATUS.BAD_REQUEST);
            }

            // Trả về đường dẫn tham chiếu đến file đã lưu trên server (Rule 17)
            const fileUrl = `/uploads/${req.file.filename}`;

            return sendSuccess(res, {
                filename: req.file.filename,
                url: fileUrl,
                size: req.file.size,
                mimetype: req.file.mimetype
            }, MESSAGES.UPLOAD.SUCCESS, HTTP_STATUS.CREATED);
        } catch (error) {
            return sendError(res, error.message);
        }
    }
}

module.exports = new UploadController();
