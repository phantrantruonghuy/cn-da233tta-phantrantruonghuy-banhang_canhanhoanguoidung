const { sendSuccess, sendError } = require('../../src/utils/response.util');

describe('Response Util', () => {
    let mockRes;

    beforeEach(() => {
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };
    });

    test('sendSuccess should return status 200 and standard response structure', () => {
        const data = { id: 1, name: 'iPhone' };
        sendSuccess(mockRes, data, 'Success');

        expect(mockRes.status).toHaveBeenCalledWith(200);
        expect(mockRes.json).toHaveBeenCalledWith({
            success: true,
            message: 'Success',
            data
        });
    });

    test('sendError should return status 500 by default', () => {
        sendError(mockRes, 'Internal Error');

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
            success: false,
            message: 'Internal Error'
        });
    });
});
