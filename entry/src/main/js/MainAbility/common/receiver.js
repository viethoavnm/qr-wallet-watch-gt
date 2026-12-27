/**
 * Nhận thẻ + ảnh từ app Android qua Wear Engine (bản lite cho đồng hồ GT).
 *
 * Giao thức (giống app ArkTS, khớp WearEngineBridge.kt):
 *  - tin nhắn {"t":"begin","count":N}
 *  - tin nhắn {"t":"file","name":"<tên>"} rồi tới chính file đó
 *  - file cuối luôn là cards.json -> báo trang chính nạp lại.
 * Wear Engine lưu file nhận được trong internal://app/ nhưng có thể không giữ tên gốc,
 * nên file được đổi lại theo tên đã báo trước.
 * Đồng hồ GT chỉ nhận dữ liệu khi app đang mở ở màn hình chính.
 */
import file from '@system.file';
import { P2pClient } from './wearengine.js';
import { PHONE_PKG_NAME, PHONE_FINGERPRINT } from './config.js';

var APP_DIR = 'internal://app/';
var CARDS_FILE = 'cards.json';
var CARD_IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];

// Lưu ý: JerryScript trên đồng hồ lite KHÔNG hỗ trợ biểu thức chính quy (/.../ làm hỏng cả trang
// khi biên dịch sang bytecode), nên các phép kiểm tra tên file dưới đây viết bằng tay.

function isDigit(c) {
    return c >= 48 && c <= 57;
}

function isAlnumOrUnderscore(c) {
    return isDigit(c) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95;
}

/** Tên file đơn giản: [A-Za-z0-9_][A-Za-z0-9._-]{0,127} (chống ghi ra ngoài thư mục app). */
function isSafeName(name) {
    if (typeof name !== 'string' || name.length < 1 || name.length > 128) {
        return false;
    }
    if (!isAlnumOrUnderscore(name.charCodeAt(0))) {
        return false;
    }
    for (var i = 1; i < name.length; i++) {
        var c = name.charCodeAt(i);
        if (!isAlnumOrUnderscore(c) && c !== 46 && c !== 45) { // '.' '-'
            return false;
        }
    }
    return true;
}

/** Ảnh do app điện thoại tạo ra: card_<số>.<jpg|jpeg|png|gif|webp|bmp> (không phân biệt hoa thường). */
function isCardImage(name) {
    if (typeof name !== 'string') {
        return false;
    }
    var lower = name.toLowerCase();
    if (lower.indexOf('card_') !== 0) {
        return false;
    }
    var dot = lower.indexOf('.', 5);
    if (dot <= 5 || lower.lastIndexOf('.') !== dot) {
        return false;
    }
    for (var i = 5; i < dot; i++) {
        if (!isDigit(lower.charCodeAt(i))) {
            return false;
        }
    }
    return CARD_IMAGE_EXTS.indexOf(lower.substring(dot + 1)) >= 0;
}

function baseName(path) {
    var parts = String(path || '').split('/');
    return parts[parts.length - 1];
}

/** Đường dẫn file nhận được dạng internal://app/<tên> hoặc app/ace/data/<gói>/<tên>. */
function toAppUri(path) {
    if (!path) {
        return '';
    }
    if (String(path).indexOf('internal://') === 0) {
        return path;
    }
    return APP_DIR + baseName(path);
}

function parseControl(data) {
    var text = data;
    if (text && typeof text === 'object') {
        text = text.message;
    }
    if (typeof text !== 'string') {
        return null;
    }
    // Bỏ qua tiền tố nếu có trước dấu '{'
    var start = text.indexOf('{');
    if (start < 0) {
        return null;
    }
    try {
        return JSON.parse(text.substring(start));
    } catch (e) {
        return null;
    }
}

function deleteUnusedImages(onDone) {
    file.readText({
        uri: APP_DIR + CARDS_FILE,
        success: function (data) {
            var used = {};
            try {
                var cards = JSON.parse(data.text);
                for (var i = 0; i < cards.length; i++) {
                    if (cards[i].type === 'image' && cards[i].content) {
                        used[baseName(cards[i].content)] = true;
                    }
                }
            } catch (e) {
                onDone();
                return;
            }
            file.list({
                uri: APP_DIR,
                success: function (result) {
                    var list = result.fileList || [];
                    for (var j = 0; j < list.length; j++) {
                        var name = baseName(list[j].uri);
                        if (isCardImage(name) && !used[name]) {
                            file.delete({ uri: list[j].uri });
                        }
                    }
                    onDone();
                },
                fail: function () {
                    onDone();
                }
            });
        },
        fail: function () {
            onDone();
        }
    });
}

/**
 * Bắt đầu nhận dữ liệu. onCardsUpdated() được gọi sau khi lưu xong cards.json mới.
 * Trả về đối tượng có stop() để hủy đăng ký.
 */
export function startReceiver(onCardsUpdated) {
    var client = new P2pClient();
    var pendingNames = [];

    client.setPeerPkgName(PHONE_PKG_NAME);
    client.setPeerFingerPrint(PHONE_FINGERPRINT);

    function finished(name) {
        console.info('Gallery GT saved ' + name);
        if (name === CARDS_FILE) {
            pendingNames = [];
            deleteUnusedImages(function () {
                onCardsUpdated();
            });
        }
    }

    function onFile(info) {
        var received = toAppUri(info.name);
        var announced = pendingNames.length > 0 ? pendingNames.shift() : baseName(received);
        if (!isSafeName(announced)) {
            console.error('Gallery GT rejected file name: ' + announced);
            file.delete({ uri: received });
            return;
        }
        var target = APP_DIR + announced;
        if (received === target) {
            finished(announced);
            return;
        }
        // Xóa file cũ (nếu có) rồi đổi tên file vừa nhận thành tên đã báo trước
        file.delete({
            uri: target,
            complete: function () {
                file.move({
                    srcUri: received,
                    dstUri: target,
                    success: function () {
                        finished(announced);
                    },
                    fail: function (data, code) {
                        console.error('Gallery GT move failed (' + code + '): ' + received + ' -> ' + target);
                    }
                });
            }
        });
    }

    client.registerReceiver({
        onSuccess: function () {
            console.info('Gallery GT receiver registered');
        },
        onFailure: function () {
            console.error('Gallery GT receiver failed to register');
        },
        onReceiveMessage: function (data) {
            if (data && data.isFileType) {
                onFile(data);
                return;
            }
            var control = parseControl(data);
            if (!control) {
                console.warn('Gallery GT ignored message');
                return;
            }
            if (control.t === 'begin') {
                pendingNames = [];
            } else if (control.t === 'file' && control.name) {
                pendingNames.push(String(control.name));
            }
        }
    });

    return {
        stop: function () {
            client.unregisterReceiver({
                onSuccess: function () {
                    console.info('Gallery GT receiver stopped');
                }
            });
        }
    };
}
