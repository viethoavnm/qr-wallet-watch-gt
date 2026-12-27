#!/bin/bash
# Build bản phát hành ĐÃ KÝ (.app để tải lên AppGallery Connect) cho app GT.
# Cần sẵn trong ../signing: gallery.p12, material/, gallery_release.cer và PROFILE bên dưới
# (.cer và .p7b tải từ AppGallery Connect, xem ../signing/README.md).
set -euo pipefail
cd "$(dirname "$0")/.."

NAME=watch-gt
PROFILE=gallery_gt_release.p7b
LITE_JS=1   # app lite: mọi trang JS phải dịch được sang bytecode (.bc)

SIGN_DIR=../signing
DEVECO=/Applications/DevEco-Studio.app/Contents
export DEVECO_SDK_HOME=${DEVECO_SDK_HOME:-$DEVECO/sdk}
export PATH=$DEVECO/tools/node/bin:$PATH
HVIGOR=$DEVECO/tools/hvigor/bin/hvigorw
SIGN_TOOL=$DEVECO_SDK_HOME/default/openharmony/toolchains/lib/hap-sign-tool.jar
JAVA=$(command -v java || echo "$DEVECO/jbr/Contents/Home/bin/java")

missing=0
for f in gallery.p12 material gallery_release.cer "$PROFILE"; do
  if [ ! -e "$SIGN_DIR/$f" ]; then
    echo "Thiếu $SIGN_DIR/$f"
    missing=1
  fi
done
if [ $missing = 1 ]; then
  echo "-> Xem $SIGN_DIR/README.md để lấy chứng chỉ và profile từ AppGallery Connect."
  exit 1
fi

grep -q "PRIVACY_URL = ''" entry/src/main/js/MainAbility/common/config.js && \
  echo "CẢNH BÁO: PRIVACY_URL trong common/config.js còn trống; Huawei yêu cầu có liên kết chính sách quyền riêng tư trong app."

"$HVIGOR" --mode project -p product=release -p buildMode=release assembleApp --no-daemon

HAP=entry/build/release/outputs/default/entry-default-signed.hap
APP=build/outputs/release/$NAME-release-signed.app
[ -f "$HAP" ] && [ -f "$APP" ] || { echo "Không thấy gói đã ký"; exit 1; }

if [ $LITE_JS = 1 ]; then
  # Đồng hồ lite chạy bytecode; trang nào thiếu .bc (vd. vì dùng cú pháp JerryScript không hỗ trợ
  # như biểu thức chính quy) sẽ không mở được trên đồng hồ dù build vẫn "thành công".
  files=$(unzip -Z1 "$HAP" 'assets/js/*')
  bad=0
  for js in $(grep '\.js$' <<< "$files"); do
    if ! grep -qx "${js%.js}.bc" <<< "$files"; then
      echo "LỖI: $js không dịch được sang bytecode (.bc)"
      bad=1
    fi
  done
  [ $bad = 0 ] || exit 1
fi

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
verify=$("$JAVA" -jar "$SIGN_TOOL" verify-app -inFile "$APP" -outCertChain "$TMP/chain.cer" \
  -outProfile "$TMP/profile.p7b" 2>&1) || true
grep -q 'verify-app success' <<< "$verify" || { echo "$verify"; echo "LỖI: kiểm tra chữ ký thất bại"; exit 1; }
echo
echo "Profile trong gói:"
openssl cms -verify -noverify -inform DER -in "$TMP/profile.p7b" 2>/dev/null | python3 -c '
import json, sys, datetime
d = json.load(sys.stdin)
b = d.get("bundle-info", {})
v = d.get("validity", {})
until = datetime.datetime.fromtimestamp(v.get("not-after", 0)).strftime("%Y-%m-%d")
print("  type:", d.get("type"), "| bundle:", b.get("bundle-name"), "| hết hạn:", until)
if d.get("type") != "release":
    print("  CẢNH BÁO: đây không phải profile release, AppGallery Connect sẽ từ chối gói này")
'
echo
echo "Xong: $(pwd)/$APP"
