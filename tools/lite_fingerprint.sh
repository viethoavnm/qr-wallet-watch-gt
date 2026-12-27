#!/usr/bin/env bash
# Tính fingerprint của app đồng hồ GT (lite wearable) cho app điện thoại (setPeerFingerPrint):
#   <tên gói>_<base64(khóa công khai)>
# theo hướng dẫn Huawei: lấy khối "BEGIN CERTIFICATE" CUỐI CÙNG trong file .cer,
# đọc khóa công khai (hex), bỏ dấu ':' và khoảng trắng rồi mã hóa base64.
#
# Cách dùng: tools/lite_fingerprint.sh <file.cer> [tên gói]
# Chứng chỉ debug và release cho ra fingerprint khác nhau.
set -euo pipefail

CER="${1:?Cách dùng: $0 <file.cer> [tên gói]}"
PKG="${2:-com.viethoavnm.gallery}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Tách từng khối chứng chỉ
awk -v dir="$TMP" '
  /-----BEGIN CERTIFICATE-----/ { n++; out = dir "/cert" n ".pem" }
  n > 0 { print > out }
  /-----END CERTIFICATE-----/ { close(out) }
' "$CER"
CERTS="$(ls "$TMP"/cert*.pem 2>/dev/null | sort -V)"
[ -n "$CERTS" ] || { echo "Không tìm thấy khối BEGIN CERTIFICATE trong $CER" >&2; exit 1; }

# Chọn chứng chỉ của app (chứng chỉ lá): subject của nó không là issuer của chứng chỉ nào khác trong file.
# Thứ tự trong file có thể là lá→gốc (hap-sign-tool) hoặc gốc→lá (Huawei hướng dẫn lấy "khối cuối"),
# nên không dựa vào vị trí, trừ khi không xác định được.
ISSUERS="$(for c in $CERTS; do openssl x509 -in "$c" -noout -issuer -nameopt RFC2253 | sed 's/^issuer=//'; done)"
LAST=""
for c in $CERTS; do
  subj="$(openssl x509 -in "$c" -noout -subject -nameopt RFC2253 | sed 's/^subject=//')"
  issu="$(openssl x509 -in "$c" -noout -issuer -nameopt RFC2253 | sed 's/^issuer=//')"
  # bỏ qua chứng chỉ gốc tự ký và chứng chỉ CA đã ký cho chứng chỉ khác
  if [ "$subj" != "$issu" ] && ! grep -qxF "$subj" <<< "$ISSUERS"; then
    LAST="$c"
  fi
done
if [ -z "$LAST" ]; then
  LAST="$(tail -1 <<< "$CERTS")"
  echo "Cảnh báo: không xác định được chứng chỉ lá, dùng khối cuối cùng" >&2
fi
echo "Dùng chứng chỉ: $(openssl x509 -in "$LAST" -noout -subject -nameopt RFC2253 | sed 's/^subject=//')" >&2

# Khóa công khai (EC: mục "pub:") dạng hex
HEX="$(openssl x509 -in "$LAST" -noout -text | awk '
  /pub:|Modulus:/ { grab = 1; next }
  grab && /^ +[0-9a-fA-F:]+$/ { gsub(/[ :]/, ""); printf "%s", $0; next }
  grab { exit }
')"
[ -n "$HEX" ] || { echo "Không đọc được khóa công khai" >&2; exit 1; }

B64="$(printf '%s' "$HEX" | xxd -r -p | base64 | tr -d '\n')"
FP="${PKG}_${B64}"
echo "$FP"
if [ "${#FP}" -gt 127 ]; then
  echo "Cảnh báo: fingerprint dài ${#FP} ký tự, vượt giới hạn 127 của đồng hồ lite" >&2
fi
