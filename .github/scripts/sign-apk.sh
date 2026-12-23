#!/usr/bin/env bash
# 未署名のリリースAPKに署名し、内容を確認する。
#
# 使い方: sign-apk.sh <未署名APK> <出力APK> <タグ名>
# 環境変数: ANDROID_HOME, KEYSTORE_BASE64, KEYSTORE_PASSWORD, KEY_ALIAS,
#           KEY_PASSWORD（省略時はKEYSTORE_PASSWORDと同じ）,
#           EXPECTED_CERT_SHA256
set -euo pipefail

unsigned=$1
output=$2
tag=$3

fail() {
  echo "::error::$1"
  exit 1
}

for name in KEYSTORE_BASE64 KEYSTORE_PASSWORD KEY_ALIAS; do
  [ -n "${!name:-}" ] || fail "GitHubのSecretsに ANDROID_${name} が登録されていません"
done
export KEYSTORE_PASSWORD
export KEY_PASSWORD="${KEY_PASSWORD:-$KEYSTORE_PASSWORD}"

tools="$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)"

# 署名の前に、タグとアプリのバージョンが一致しているか確認する
badging="$("$tools/aapt2" dump badging "$unsigned")"
version="$(sed -n "s/^package:.* versionName='\([^']*\)'.*/\1/p" <<<"$badging")"
[ "v$version" = "$tag" ] || fail "タグ $tag とアプリのバージョン $version が一致しません"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
chmod 700 "$work"
invalid="ANDROID_KEYSTORE_BASE64 の内容がキーストアではありません。変換コマンドの文字ではなく、実行結果を登録してください"
tr -d '[:space:]' <<<"$KEYSTORE_BASE64" | base64 --decode >"$work/keystore" 2>/dev/null || fail "$invalid"
# 先頭のバイトで、JKS（feedfeed）かPKCS#12（30で始まる）かを確かめる
case "$(head -c 4 "$work/keystore" | od -An -tx1 | tr -d ' ')" in
  feedfeed | 30*) ;;
  *) fail "$invalid" ;;
esac

"$tools/zipalign" -p 4 "$unsigned" "$work/aligned.apk"
"$tools/apksigner" sign \
  --ks "$work/keystore" \
  --ks-key-alias "$KEY_ALIAS" \
  --ks-pass env:KEYSTORE_PASSWORD \
  --key-pass env:KEY_PASSWORD \
  --out "$work/signed.apk" \
  "$work/aligned.apk"

# 鍵が違うと利用者が上書き更新できなくなるため、これまでの署名と照合する
certificates="$("$tools/apksigner" verify --print-certs "$work/signed.apk")"
actual="$(sed -n 's/.*certificate SHA-256 digest: //p' <<<"$certificates" | sort -u)"
[ "$actual" = "$EXPECTED_CERT_SHA256" ] ||
  fail "これまでのリリースと違う鍵で署名されています（証明書のSHA-256: $actual）"

mv "$work/signed.apk" "$output"
echo "署名しました: $output（バージョン $version）"
