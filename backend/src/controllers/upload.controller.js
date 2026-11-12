const { sendSuccess, sendError } = require('../utils/response.util');
const { HTTP_STATUS, MESSAGES } = require('../constants');

class UploadController {
    uploadSingle(req, res, next) {
        try {
            if (!req.file) {
                return sendError(res, MESSAGES.UPLOAD.NO_FILE, HTTP_STATUS.BAD_REQUEST);
            }

            const relativeUrl = `/uploads/${req.file.filename}`;
            const fullUrl = `${req.protocol}://${req.get('host')}${relativeUrl}`;

            return sendSuccess(res, {
                filename: req.file.filename,
                url: fullUrl,
                relativeUrl: relativeUrl,
                size: req.file.size,
                mimetype: req.file.mimetype
            }, MESSAGES.UPLOAD.SUCCESS, HTTP_STATUS.CREATED);
        } catch (error) {
            return sendError(res, error.message);
        }
    }
}

module.exports = new UploadController();
