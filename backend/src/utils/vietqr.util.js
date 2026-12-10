const QRCode = require('qrcode');

const MOMO_BANK_BIN = '971025';
const DEFAULT_MOMO_REF = 'MOMOW2W85543967';

const BANK_NAME_BY_BIN = {
    '970422': 'MB Bank',
    '970436': 'Vietcombank',
    '970416': 'ACB',
    '970423': 'TPBank',
    '970407': 'Techcombank',
    '970418': 'BIDV',
    '970415': 'VietinBank',
    '970432': 'VPBank',
    '970448': 'OCB',
    '971025': 'MoMo'
};

function getVietQrConfig() {
    const bankBin = String(process.env.VIETQR_BANK_BIN || MOMO_BANK_BIN).trim();
    const bankName = String(process.env.VIETQR_BANK_NAME || BANK_NAME_BY_BIN[bankBin] || 'Ngân hàng VietQR').trim();
    const accountNumber = String(process.env.VIETQR_ACCOUNT_NO || '0961157102').trim();
    const accountName = String(process.env.VIETQR_ACCOUNT_NAME || 'PHAN TRAN TRUONG HUY').trim();
    const hasExplicitRef = process.env.VIETQR_MOMO_REF !== undefined;
    const referenceLabel = hasExplicitRef
        ? String(process.env.VIETQR_MOMO_REF || '').trim()
        : (bankBin === MOMO_BANK_BIN ? DEFAULT_MOMO_REF : '');

    return {
        bankBin,
        bankName,
        accountNumber,
        accountName,
        referenceLabel,
        serviceCode: 'QRIBFTTA'
    };
}

const DEFAULT_VIETQR_CONFIG = getVietQrConfig();

/**
 * Định dạng chuỗi TLV chuẩn EMVCo: Tag (2 ký tự) + Length (2 chữ số) + Value
 */
function formatTlv(tag, value) {
    const valStr = String(value ?? '');
    const lenStr = String(valStr.length).padStart(2, '0');
    return `${tag}${lenStr}${valStr}`;
}

/**
 * Tính checksum CRC-16/CCITT-FALSE (polynomial 0x1021, init 0xFFFF) theo chuẩn EMVCo / NAPAS VietQR
 */
function crc16Ccitt(input) {
    let crc = 0xFFFF;
    const str = String(input || '');
    for (let i = 0; i < str.length; i++) {
        crc ^= (str.charCodeAt(i) & 0xFF) << 8;
        for (let bit = 0; bit < 8; bit++) {
            if ((crc & 0x8000) !== 0) {
                crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
            } else {
                crc = (crc << 1) & 0xFFFF;
            }
        }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Chuẩn hóa nội dung chuyển khoản về ASCII không dấu để mọi app ngân hàng/ví đọc ổn định
 */
function sanitizeTransferDescription(text, maxLength = 50) {
    return String(text || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .replace(/[^a-zA-Z0-9\s-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLength);
}

/**
 * Tạo chuỗi dữ liệu EMVCo / VietQR động gắn sẵn số tiền & nội dung đơn hàng
 */
function buildDynamicVietQrPayload({
    amount = 0,
    description = '',
    bankBin,
    accountNumber,
    referenceLabel,
    serviceCode
} = {}) {
    const cfg = getVietQrConfig();
    const resolvedBankBin = bankBin !== undefined ? bankBin : cfg.bankBin;
    const resolvedAccountNumber = accountNumber !== undefined ? accountNumber : cfg.accountNumber;
    const resolvedReferenceLabel = referenceLabel !== undefined
        ? referenceLabel
        : (resolvedBankBin === MOMO_BANK_BIN ? cfg.referenceLabel : '');
    const resolvedServiceCode = serviceCode !== undefined ? serviceCode : cfg.serviceCode;

    const numericAmount = Math.max(0, Math.round(Number(amount) || 0));
    const initiationMethod = numericAmount > 0 ? '12' : '11'; // 12 = Dynamic QR, 11 = Static QR

    // Tag 38: Merchant Account Information (NAPAS VietQR)
    const beneficiaryInfo = formatTlv('00', resolvedBankBin) + formatTlv('01', resolvedAccountNumber);
    const napasGuid = formatTlv('00', 'A000000727');
    const merchantAccountInfo = napasGuid + formatTlv('01', beneficiaryInfo) + formatTlv('02', resolvedServiceCode);

    // Tag 62: Additional Data Field Template (chỉ gắn ref MoMo W2W khi dùng MoMo hoặc có ref cấu hình + nội dung CK)
    const cleanDesc = sanitizeTransferDescription(description);
    let additionalDataContent = '';
    if (resolvedReferenceLabel) {
        additionalDataContent += formatTlv('05', resolvedReferenceLabel);
    }
    if (cleanDesc) {
        additionalDataContent += formatTlv('08', cleanDesc);
    }

    const parts = [
        formatTlv('00', '01'),                 // Payload Format Indicator
        formatTlv('01', initiationMethod),     // Point of Initiation Method
        formatTlv('38', merchantAccountInfo),  // VietQR / NAPAS 247 Account
        formatTlv('53', '704')                 // Currency: VND (ISO 4217)
    ];

    if (numericAmount > 0) {
        parts.push(formatTlv('54', String(numericAmount))); // Transaction Amount
    }

    parts.push(formatTlv('58', 'VN'));         // Country Code

    if (additionalDataContent) {
        parts.push(formatTlv('62', additionalDataContent));
    }

    const bodyForCrc = parts.join('') + '6304';
    const checksum = crc16Ccitt(bodyForCrc);
    return bodyForCrc + checksum;
}

/**
 * Sinh ảnh QR Data URL (PNG base64) trực tiếp từ chuỗi VietQR động cho đơn hàng
 */
async function generateOrderVietQr({ amount = 0, orderCode = '', paymentMethod = 'momo' } = {}) {
    const cfg = getVietQrConfig();
    const cleanCode = sanitizeTransferDescription(orderCode, 35);
    const transferContent = cleanCode ? `TT ${cleanCode}` : 'Thanh toan don hang';
    const numericAmount = Math.max(0, Math.round(Number(amount) || 0));

    const payload = buildDynamicVietQrPayload({
        amount: numericAmount,
        description: transferContent,
        bankBin: cfg.bankBin,
        accountNumber: cfg.accountNumber,
        referenceLabel: cfg.referenceLabel,
        serviceCode: cfg.serviceCode
    });

    const qrDataUrl = await QRCode.toDataURL(payload, {
        errorCorrectionLevel: 'M',
        width: 320,
        margin: 2,
        color: {
            dark: '#111111',
            light: '#FFFFFF'
        }
    });

    return {
        algorithm: 'EMVCo-VietQR-TLV-CRC16',
        paymentMethod: String(paymentMethod || 'momo').toLowerCase(),
        bankBin: cfg.bankBin,
        bankName: cfg.bankName,
        accountNumber: cfg.accountNumber,
        accountName: cfg.accountName,
        amount: numericAmount,
        transferContent,
        payload,
        qrDataUrl
    };
}

module.exports = {
    DEFAULT_VIETQR_CONFIG,
    getVietQrConfig,
    formatTlv,
    crc16Ccitt,
    sanitizeTransferDescription,
    buildDynamicVietQrPayload,
    generateOrderVietQr
};
