import router from '@system.router';
import { loadCards, saveCards, loadDisplayMode, saveDisplayMode, decorate, strip } from '../../common/store.js';

export default {
    data: {
        cards: [],
        cover: false
    },
    onInit() {
        var self = this;
        loadDisplayMode(function (mode) {
            self.cover = mode === 'cover';
        });
        loadCards(function (list) {
            self.cards = decorate(list);
        });
    },
    setContain() {
        this.cover = false;
        saveDisplayMode('contain');
    },
    setCover() {
        this.cover = true;
        saveDisplayMode('cover');
    },
    toggleCard(idx) {
        var list = this.cards.slice(0);
        if (idx < 0 || idx >= list.length) {
            return;
        }
        list[idx].enabled = !list[idx].enabled;
        this.cards = list;
        saveCards(strip(list));
    },
    openPrivacy() {
        router.replace({
            uri: 'pages/privacy/privacy'
        });
    },
    goBack() {
        router.replace({
            uri: 'pages/index/index'
        });
    },
    onSwipe(e) {
        if (e.direction === 'right') {
            this.goBack();
        }
    }
};
