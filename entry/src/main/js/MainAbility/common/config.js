/**
 * Kết nối Wear Engine với app "QR Wallet" (Android) trên điện thoại.
 */

/** Package name của app Android. */
export var PHONE_PKG_NAME = 'com.viethoavnm.hw_watch_gallery';

/**
 * SHA-256 chứng chỉ ký app Android (viết HOA, KHÔNG có dấu ':'), phải là fingerprint đã đăng ký
 * cho app Android trên AppGallery Connect. Giá trị dưới đây là chứng chỉ DEBUG của máy phát triển;
 * khi app Android ký bằng keystore release, thay bằng SHA-256 của keystore đó.
 */
export var PHONE_FINGERPRINT = '37F9B7F38C9B82EEBE4CC4C1F1A3721AE52F2760FDFA0C5ABCDC0EF9E60C9380';

/**
 * Địa chỉ web của chính sách quyền riêng tư, phải trùng với URL khai trên AppGallery Connect.
 * Có giá trị thì trang Quyền riêng tư hiện thêm mã QR để mở bản đầy đủ (tối đa 256 ký tự).
 */
export var PRIVACY_URL = 'https://viethoavnm.github.io/qr-wallet-privacy/';
