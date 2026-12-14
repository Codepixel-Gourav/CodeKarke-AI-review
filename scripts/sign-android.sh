#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_KEYSTORE:?absolute upload keystore path}" "${ANDROID_ALIAS:?key alias}" "${ANDROID_STORE_PASSWORD:?store password}" "${ANDROID_KEY_PASSWORD:?key password}" "${BUILD_NUMBER:?positive version code}"
[[ "$ANDROID_KEYSTORE" = /* && -f "$ANDROID_KEYSTORE" && "$BUILD_NUMBER" =~ ^[1-9][0-9]*$ ]]
npm run mobile:sync
(cd native/android && bash gradlew --no-daemon bundleRelease)
bundle=native/android/app/build/outputs/bundle/release/app-release.aab
mkdir -p target
out="target/CodeKarke-$BUILD_NUMBER.aab"
test ! -e "$out"
jarsigner -keystore "$ANDROID_KEYSTORE" -storepass:env ANDROID_STORE_PASSWORD -keypass:env ANDROID_KEY_PASSWORD -signedjar "$out" "$bundle" "$ANDROID_ALIAS"
jarsigner -verify "$out"
