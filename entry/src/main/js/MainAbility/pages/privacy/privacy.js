import router from '@system.router';
import { PRIVACY_URL } from '../../common/config.js';

export default {
    data: {
        url: PRIVACY_URL,
        hasUrl: PRIVACY_URL.length > 0
    },
    goBack() {
        router.replace({
            uri: 'pages/settings/settings'
        });
    },
    onSwipe(e) {
        if (e.direction === 'right') {
            this.goBack();
        }
    }
};
