/**
 * Lưu trữ dữ liệu thẻ trên đồng hồ GT (lite wearable).
 *
 * cards.json (cùng định dạng với app ArkTS và app điện thoại):
 *   [{ "id", "title", "type": "qr" | "image", "content", "enabled" }]
 * Thẻ ảnh: `content` là TÊN FILE nằm trong internal://app/ (ảnh nhận từ điện thoại).
 */
import file from '@system.file';
import storage from '@system.storage';

export const CARDS_URI = 'internal://app/cards.json';
const DISPLAY_MODE_KEY = 'displayMode';
const FILE_IO_ERROR = 300;

/**
 * Thẻ mẫu cho lần đầu mở app, khi điện thoại chưa đồng bộ lần nào (chưa có cards.json).
 * Chỉ trả về từ bộ nhớ, KHÔNG ghi ra file: bộ nhận xóa cards.json cũ rồi mới chuyển file mới vào,
 * ghi đúng lúc đó sẽ làm hỏng lần đồng bộ. Quét mã sẽ ra hướng dẫn thêm thẻ thật.
 */
function sampleCards() {
    return [{
        id: 'sample',
        title: 'Thẻ mẫu',
        type: 'qr',
        content: 'QR Wallet sample card. Add your own cards from the companion phone app.',
        enabled: true
    }];
}

export function loadCards(callback) {
    file.readText({
        uri: CARDS_URI,
        success: function (data) {
            var list = [];
            try {
                var parsed = JSON.parse(data.text);
                if (Array.isArray(parsed)) {
                    list = parsed;
                }
            } catch (e) {
                console.error('cards.json không hợp lệ: ' + e);
            }
            callback(list);
        },
        fail: function (data, code) {
            // Lỗi đọc file thì có thể đã có thẻ thật, không được hiện thẻ mẫu thay vào
            callback(code === FILE_IO_ERROR ? [] : sampleCards());
        }
    });
}

export function saveCards(list, callback) {
    file.writeText({
        uri: CARDS_URI,
        text: JSON.stringify(list),
        success: function () {
            if (callback) {
                callback(true);
            }
        },
        fail: function (data, code) {
            console.error('Lỗi lưu cards.json: ' + code);
            if (callback) {
                callback(false);
            }
        }
    });
}

/** Đường dẫn ảnh của thẻ: tên file -> internal://app/<tên>. */
export function imageUri(content) {
    if (!content) {
        return '';
    }
    if (content.indexOf('internal://') === 0) {
        return content;
    }
    var parts = content.split('/');
    return 'internal://app/' + parts[parts.length - 1];
}

/** Chuẩn hóa danh sách để hiển thị (thêm src cho ảnh, enabled mặc định true). */
export function decorate(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
        var c = list[i];
        out.push({
            id: String(c.id),
            title: c.title || '',
            type: c.type === 'image' ? 'image' : 'qr',
            content: c.content || '',
            enabled: c.enabled !== false,
            // Component qrcode của bản lite nhận tối đa 256 ký tự
            qrOk: c.type === 'image' || (c.content || '').length <= 256,
            src: c.type === 'image' ? imageUri(c.content) : ''
        });
    }
    return out;
}

/** Bỏ trường hiển thị trước khi lưu. */
export function strip(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
        var c = list[i];
        out.push({ id: c.id, title: c.title, type: c.type, content: c.content, enabled: c.enabled });
    }
    return out;
}

export function loadDisplayMode(callback) {
    storage.get({
        key: DISPLAY_MODE_KEY,
        default: 'contain',
        success: function (value) {
            callback(value === 'cover' ? 'cover' : 'contain');
        },
        fail: function () {
            callback('contain');
        }
    });
}

export function saveDisplayMode(mode) {
    storage.set({
        key: DISPLAY_MODE_KEY,
        value: mode
    });
}
