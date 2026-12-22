#!/usr/bin/env bash
# Rebuild downloads/inkline.apk without Gradle.
# Needs JDK 17+ and Android SDK build-tools 34.0.0 + platform android-34.
# Usage: JAVA_HOME=... ANDROID_HOME=... ./android/inkline/build.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(cd "$APP_DIR/../.." && pwd)"
: "${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK folder}"
: "${JAVA_HOME:?Set JAVA_HOME to a JDK 17+ folder}"
BT="$ANDROID_HOME/build-tools/34.0.0"
AJAR="$ANDROID_HOME/platforms/android-34/android.jar"
OUT="${TMPDIR:-/tmp}/inkline-apk-build"
KEYSTORE="${INKLINE_KEYSTORE:-/tmp/inkline-release.jks}"
KS_PASS="${INKLINE_KEYSTORE_PASS:?Set INKLINE_KEYSTORE_PASS to the keystore password}"
KEY_PASS="${INKLINE_KEY_PASS:-$KS_PASS}"
export PATH="$JAVA_HOME/bin:$PATH"

rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex" "$REPO_DIR/downloads"
cd "$APP_DIR"

"$BT/aapt2" compile --dir res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$AJAR" --manifest AndroidManifest.xml \
  -A assets --java "$OUT/gen" --min-sdk-version 29 --target-sdk-version 34 "$OUT/res.zip"

javac -source 8 -target 8 -classpath "$AJAR" -d "$OUT/classes" \
  "$OUT/gen/net/leonlink/inkline/R.java" src/net/leonlink/inkline/MainActivity.java

"$BT/d8" --lib "$AJAR" --min-api 29 --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class')

cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT/dex" && zip -q -j "$OUT/unsigned.apk" classes.dex)
"$BT/zipalign" -p -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -alias inkline -keyalg RSA -keysize 2048 \
    -validity 10000 -storepass "$KS_PASS" -keypass "$KEY_PASS" \
    -dname "CN=Inkline, O=LeonLink, C=US"
fi

"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias inkline \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KEY_PASS" \
  --out "$REPO_DIR/downloads/inkline.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify --verbose "$REPO_DIR/downloads/inkline.apk"
echo "Built $REPO_DIR/downloads/inkline.apk"
