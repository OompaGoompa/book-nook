#!/bin/bash
# Exercise the public SDK declarations, native scene, bundled WebKit app and first save.
set -eu
app="$PWD/ios/build/BookNook.app"
mkdir -p "$app/Library"
cp ios/build/Library/* "$app/Library/"
id=com.oompagoompa.booknook
frameworks=(-framework UIKit -framework Foundation -framework WebKit -framework AVFoundation -framework CoreMedia -framework AVFAudio -framework MediaPlayer -framework PDFKit -framework UniformTypeIdentifiers)
xcrun --sdk iphoneos clang -target arm64-apple-ios17.4 -fobjc-arc -fblocks -Os ios/BookNook.m "${frameworks[@]}" -Wl,-headerpad,1000 -Wl,-no_adhoc_codesign -o ios/build/Device
xcrun --sdk iphonesimulator clang -DBP_AUDIO_TEST=1 -target "$(uname -m)-apple-ios17.4-simulator" -fobjc-arc -fblocks -Os ios/BookNook.m "${frameworks[@]}" -o "$app/BookNook"
python3 - <<'PY'
import plistlib
from pathlib import Path
role="UIWindowSceneSessionRoleApplication"
scene=dict(UISceneConfigurationName="Books",UISceneDelegateClassName="NookScene",UISceneClassName="UIWindowScene")
info=dict(CFBundleIdentifier="com.oompagoompa.booknook",CFBundleName="BookNook",CFBundleExecutable="BookNook",CFBundlePackageType="APPL",CFBundleShortVersionString="2.10.0",CFBundleVersion="25",MinimumOSVersion="17.4",CFBundleSupportedPlatforms=["iPhoneSimulator"],UIDeviceFamily=[1],UILaunchScreen={},UIBackgroundModes=["audio"],UIApplicationSceneManifest=dict(UIApplicationSupportsMultipleScenes=False,UISceneConfigurations={role:[scene]}))
Path("ios/build/BookNook.app/Info.plist").write_bytes(plistlib.dumps(info))
PY
cat ios/smoke-audio.js >> "$app/Library/app.js"
codesign --force -s - "$app"
device=$(xcrun simctl list devices available -j | python3 -c 'import json,sys;print(next(d["udid"] for runtime,devices in json.load(sys.stdin)["devices"].items() if "iOS" in runtime for d in devices if d["name"].startswith("iPhone")))')
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$app"
for attempt in 1 2; do
  xcrun simctl launch --terminate-running-process "$device" "$id"
  folder=$(xcrun simctl get_app_container "$device" "$id" data)
  # Cold WebKit initialization can run slowly under the hosted software renderer.
  echo "Waiting for a saved library on launch $attempt"
  for _ in {1..150}; do
    if test -s "$folder/Documents/library.json"; then break; fi
    sleep 1
  done
  if ! test -s "$folder/Documents/library.json"; then
    echo "Missing saved library on launch $attempt"
    xcrun simctl io "$device" screenshot "ios/build/launch-$attempt-stalled.png" || true
    xcrun simctl spawn "$device" launchctl list | grep "$id" || true
    exit 1
  fi
  sleep 6
  xcrun simctl spawn "$device" launchctl list | grep "$id" | grep -E '^[[:space:]]*[0-9]+'
  xcrun simctl io "$device" screenshot "ios/build/launch-$attempt.png"
done

# Silent MPEG-1 Layer III frames, 128 kbps stereo, 44.1 kHz. No external assets.
python3 - "$folder/Documents" <<'PY'
import sys
from pathlib import Path
for i in (1,2):
    (Path(sys.argv[1])/f"Part {i}.mp3").write_bytes((bytes.fromhex("fffb9000")+bytes(413))*1800)
PY
SIMCTL_CHILD_BP_AUDIO_TEST=1 xcrun simctl launch --terminate-running-process "$device" "$id"
log="$folder/Documents/test-log.txt"
for _ in {1..180}; do
  if grep -qE '^(passed|failed)' "$log" 2>/dev/null; then break; fi
  sleep 1
done
xcrun simctl io "$device" screenshot ios/build/launch-listen.png
cat "$log"
grep -q '^passed' "$log"

SIMCTL_CHILD_BP_AUDIO_TEST=pdf xcrun simctl launch --terminate-running-process "$device" "$id"
log="$folder/Documents/pdf-log.txt"
for _ in {1..100}; do
  if test -s "$log"; then break; fi
  sleep 1
done
sleep 2
xcrun simctl io "$device" screenshot ios/build/launch-pdf.png
cat "$log"
grep -q '^passed' "$log"
