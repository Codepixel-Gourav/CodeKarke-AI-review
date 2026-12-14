#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${APPLE_TEAM_ID:?developer team ID}" "${APPLE_EXPORT_OPTIONS:?path to App Store export options plist}" "${BUILD_NUMBER:?positive build number}"
[[ -f "$APPLE_EXPORT_OPTIONS" && "$BUILD_NUMBER" =~ ^[1-9][0-9]*$ ]]
[[ "$(/usr/libexec/PlistBuddy -c "Print :destination" "$APPLE_EXPORT_OPTIONS")" == "export" ]]
npm run mobile:sync
output="$PWD/target/ios-$BUILD_NUMBER"
mkdir -p target
mkdir "$output"
xcodebuild -project native/ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$output/CodeKarke.xcarchive" \
  DEVELOPMENT_TEAM="$APPLE_TEAM_ID" CURRENT_PROJECT_VERSION="$BUILD_NUMBER" archive
xcodebuild -exportArchive -archivePath "$output/CodeKarke.xcarchive" \
  -exportOptionsPlist "$APPLE_EXPORT_OPTIONS" -exportPath "$output/export"
