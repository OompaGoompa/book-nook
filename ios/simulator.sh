#!/bin/bash
# Exercise the public SDK declarations, native scene, bundled WebKit app and first save.
set -eu
app="$PWD/ios/build/BookNook.app"
mkdir -p "$app/Library"
cp ios/build/Library/* "$app/Library/"
id=com.oompagoompa.booknook
frameworks=(-framework UIKit -framework Foundation -framework WebKit -framework AVFAudio -framework MediaPlayer -framework PDFKit -framework UniformTypeIdentifiers)
xcrun --sdk iphoneos clang -target arm64-apple-ios17.4 -fobjc-arc -fblocks -Os ios/BookNook.m "${frameworks[@]}" -Wl,-headerpad,1000 -Wl,-no_adhoc_codesign -o ios/build/Device
xcrun --sdk iphonesimulator clang -target "$(uname -m)-apple-ios17.4-simulator" -fobjc-arc -fblocks -Os ios/BookNook.m "${frameworks[@]}" -o "$app/BookNook"
python3 - <<'PY'
import plistlib
from pathlib import Path
role="UIWindowSceneSessionRoleApplication"
scene=dict(UISceneConfigurationName="Books",UISceneDelegateClassName="NookScene",UISceneClassName="UIWindowScene")
info=dict(CFBundleIdentifier="com.oompagoompa.booknook",CFBundleName="BookNook",CFBundleExecutable="BookNook",CFBundlePackageType="APPL",CFBundleShortVersionString="1.7.1",CFBundleVersion="10",MinimumOSVersion="17.4",CFBundleSupportedPlatforms=["iPhoneSimulator"],UIDeviceFamily=[1],UILaunchScreen={},UIBackgroundModes=["audio"],UIApplicationSceneManifest=dict(UIApplicationSupportsMultipleScenes=False,UISceneConfigurations={role:[scene]}))
Path("ios/build/BookNook.app/Info.plist").write_bytes(plistlib.dumps(info))
PY
codesign --force -s - "$app"
device=$(xcrun simctl list devices available -j | python3 -c 'import json,sys;print(next(d["udid"] for runtime,devices in json.load(sys.stdin)["devices"].items() if "iOS" in runtime for d in devices if d["name"].startswith("iPhone")))')
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$app"
for attempt in 1 2; do
  xcrun simctl launch --terminate-running-process "$device" "$id"
  folder=$(xcrun simctl get_app_container "$device" "$id" data)
  for _ in {1..45}; do
    if test -s "$folder/Documents/library.json"; then break; fi
    sleep 1
  done
  test -s "$folder/Documents/library.json"
  sleep 6
  xcrun simctl spawn "$device" launchctl list | grep "$id" | grep -E '^[[:space:]]*[0-9]+'
  xcrun simctl io "$device" screenshot "ios/build/launch-$attempt.png"
done
