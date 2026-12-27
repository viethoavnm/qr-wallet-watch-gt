import app from '@system.app';
import router from '@system.router';
import brightness from '@system.brightness';
import { loadCards, loadDisplayMode, decorate } from '../../common/store.js';
import { startReceiver } from '../../common/receiver.js';

// Bộ nhận dữ liệu từ điện thoại: chỉ hoạt động khi màn hình chính đang mở
var receiver = null;

export default {
    data: {
        cards: [],
        index: 0,
        cover: false,
        showTitle: true,
        emptyHint: 'Mở app QR Wallet trên điện thoại và bấm Đồng bộ'
    },
    onInit() {
        // Giữ màn hình sáng khi đang xem mã QR
        brightness.setKeepScreenOn({
            keepScreenOn: true
        });
        this.reload();
        var self = this;
        receiver = startReceiver(function () {
            self.index = 0;
            self.reload();
        });
    },
    onDestroy() {
        if (receiver) {
            receiver.stop();
            receiver = null;
        }
        brightness.setKeepScreenOn({
            keepScreenOn: false
        });
    },
    reload() {
        var self = this;
        loadDisplayMode(function (mode) {
            self.cover = mode === 'cover';
        });
        loadCards(function (list) {
            var all = decorate(list);
            var active = [];
            for (var i = 0; i < all.length; i++) {
                if (all[i].enabled) {
                    active.push(all[i]);
                }
            }
            self.cards = active;
            if (self.index >= active.length) {
                self.index = 0;
            }
            self.emptyHint = all.length > 0
                ? 'Giữ màn hình để mở Cài đặt và bật thẻ'
                : 'Mở app QR Wallet trên điện thoại và bấm Đồng bộ';
        });
    },
    onChange(e) {
        this.index = e.index;
        this.showTitle = true;
    },
    toggleTitle() {
        this.showTitle = !this.showTitle;
    },
    openSettings() {
        router.replace({
            uri: 'pages/settings/settings'
        });
    },
    onSwipe(e) {
        // Quy ước của đồng hồ GT: vuốt phải để thoát ứng dụng
        if (e.direction === 'right') {
            app.terminate();
        }
    }
};
