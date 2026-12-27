# QR Wallet cho HUAWEI WATCH GT (lite wearable)

App đồng hồ hiển thị mã QR và ảnh thẻ, dành cho dòng **WATCH GT / FIT / D** (đồng hồ thể thao, lite wearable).
Dòng đồng hồ thông minh (WATCH 5, Ultimate…) dùng bản ArkTS ở `../watch`.
App điện thoại đi kèm là **QR Wallet** (`../phone`).

- Bundle: `com.viethoavnm.gallery`, trùng với bản ArkTS để app điện thoại chỉ cần nhắm một tên gói.
- Mô hình FA, JS (HML/CSS/JS), `deviceType: liteWearable`. Bản dịch đích 6.1.1(24), chạy được từ 4.0.0(10).
- Dự án tạo theo mẫu "[Lite]Empty Ability" của DevEco Studio 6.1 và build bằng hvigor.

## Tính năng

- **Màn chính:**
  - Vuốt dọc để chuyển thẻ. Mã QR do đồng hồ tự vẽ bằng component `qrcode`.
  - Chạm để ẩn/hiện tên thẻ, **chạm giữ** để mở Cài đặt, **vuốt phải** để thoát.
  - Màn hình luôn sáng khi đang xem.
- **Thẻ mẫu:** khi điện thoại chưa đồng bộ lần nào, app hiện một "Thẻ mẫu" (`common/store.js`) để không bị trống.
  Thẻ này mất sau lần đồng bộ đầu tiên.
- **Cài đặt:** chọn hiển thị "vừa khung tròn" hoặc "phóng to tối đa", bật/tắt từng thẻ. Vuốt phải để quay lại.
- **Quyền riêng tư:** mở từ Cài đặt. Khi có `PRIVACY_URL` trong `common/config.js`, trang hiện thêm mã QR dẫn tới bản đầy đủ.
- **Nhận dữ liệu từ điện thoại Android** qua Wear Engine (`js/MainAbility/common/receiver.js`), cùng giao thức với
  bản ArkTS:
  - `{"t":"begin"}`, rồi với mỗi file: `{"t":"file","name":…}` kèm chính file đó. File cuối luôn là `cards.json`.
  - File được lưu ở `internal://app/<tên>`. Tên nào chứa đường dẫn sẽ bị từ chối.
  - Ảnh `card_*` không còn dùng sẽ được dọn.

## Cấu hình kết nối

| Ở đâu | Giá trị |
|---|---|
| `entry/src/main/js/MainAbility/common/config.js` | `PHONE_FINGERPRINT` = SHA-256 chứng chỉ ký app Android (viết HOA, không có `:`). Hiện là chứng chỉ **debug** |
| `../phone/android/gradle.properties` | `huawei.liteWatchFingerprint` = fingerprint của app GT, tính bằng `tools/lite_fingerprint.sh` |

```bash
# Tính fingerprint từ chứng chỉ ký app GT (.cer). Debug và release cho ra kết quả khác nhau.
tools/lite_fingerprint.sh path/to/gallery_gt.cer
# -> com.viethoavnm.gallery_BCN5uq64LF...   (dán vào huawei.liteWatchFingerprint)
```

App Android tự thử fingerprint của đồng hồ thông minh (`huawei.watchAppId`) và của GT (`huawei.liteWatchFingerprint`),
rồi nhớ fingerprint nào dùng được cho từng đồng hồ.

## Build

```bash
export DEVECO_SDK_HOME=/Applications/DevEco-Studio.app/Contents/sdk
export PATH=/Applications/DevEco-Studio.app/Contents/tools/node/bin:$PATH
HVIGOR=/Applications/DevEco-Studio.app/Contents/tools/hvigor/bin/hvigorw
$HVIGOR --mode module -p module=entry@default -p product=default -p buildMode=debug assembleHap --no-daemon   # HAP debug
$HVIGOR --mode project -p product=default -p buildMode=release assembleApp --no-daemon                       # .app phát hành
```

## Cài lên đồng hồ GT

Đồng hồ GT **không có** gỡ lỗi qua Wi-Fi. App được cài thông qua **điện thoại Android**: Huawei khuyên dùng máy Huawei
không chạy HarmonyOS NEXT, cài HUAWEI Health và **HUAWEI DevEco Assistant**.

1. Ghép nối đồng hồ GT với điện thoại Android đó bằng Huawei Health.
2. Mở DevEco Assistant, vào tab **Lite Wearable** để lấy **UDID** của đồng hồ.
3. Trên AppGallery Connect › Certificates, app IDs, and profiles:
   - Thêm thiết bị (Devices) bằng UDID vừa lấy.
   - Tạo app `com.viethoavnm.gallery`.
   - Tạo chứng chỉ **debug** và profile **debug** có chọn thiết bị đó.
4. Trong DevEco Studio, mở thư mục này, vào File › Project Structure › Signing Configs, rồi điền `.p12`, `.cer`, `.p7b`.
5. Build HAP debug đã ký, chép vào `/sdcard/haps/` trên điện thoại, rồi bấm **Install watch app** trong DevEco Assistant.
6. Tính `huawei.liteWatchFingerprint` từ file `.cer` debug, điền vào app Android rồi build lại app Android.

## Phát hành

Làm giống bản ArkTS (xem `../watch/HUONG_DAN_PHAT_HANH.md`), chỉ khác ba điểm:

- Trong AppGallery Connect chọn thiết bị **Watch › Sports watch**. Gói HAP tối đa 20 MB, gói hiện tại khoảng 110 KB.
- Khóa ký dùng chung `../signing/` (xem README trong đó). Profile release của app GT lưu thành
  `../signing/gallery_gt_release.p7b`, rồi chạy:
  ```bash
  tools/build_release.sh   # -> build/outputs/release/watch-gt-release-signed.app
  ```
- Sau khi ký bằng chứng chỉ **release**, tính lại fingerprint từ `gallery_release.cer` cho app Android:
  `tools/lite_fingerprint.sh ../signing/gallery_release.cer`.

## Lưu ý khi sửa code JS

JerryScript trên đồng hồ lite **không hỗ trợ biểu thức chính quy**. Chỉ một `/.../` cũng làm cả trang không dịch được sang
bytecode (`.bc`). Khi đó hvigor chỉ cảnh báo *"Failed to convert ... to a snapshot"* và vẫn báo build thành công, nhưng
trang đó sẽ không chạy được trên đồng hồ. `tools/build_release.sh` sẽ dừng lại với lỗi nếu có trang nào thiếu `.bc`.

## Giới hạn đã biết

- **iPhone:** theo forum Huawei (chưa xác minh chính thức), Huawei Health trên iOS không có kho app cho đồng hồ thể thao,
  và Wear Engine iOS chỉ dùng được cho app cài sẵn. Nghĩa là **đồng hồ GT ghép với iPhone nhiều khả năng không cài được
  app này**, cũng như không nhận được dữ liệu. Hãy dùng điện thoại Android.
- **Thẻ ảnh:** tài liệu Huawei nói một số đồng hồ lite chỉ hiển thị ảnh đã chuyển sẵn sang bitmap lúc build. Việc
  hiển thị ảnh JPG nhận lúc chạy (`internal://app/…`) **cần thử trên đồng hồ thật**. Thẻ QR không bị ảnh hưởng, vì
  đồng hồ tự vẽ mã.
- Mã QR tối đa **256 ký tự**. Mã dài hơn sẽ hiện thông báo thay cho mã.
- Đồng hồ chỉ nhận dữ liệu khi app đang mở ở màn hình chính. App điện thoại sẽ ping để mở app trước khi gửi.
- `common/wearengine.js` là **Wear Engine SDK (Lite Wearable) 5.0.2.306** của Huawei, giấy phép Apache 2.0, tải từ
  https://developer.huawei.com/consumer/en/doc/connectivity-Library/litewearable-sdk-cn-0000001705004353
