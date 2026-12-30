# Books & Paws on iPhone

The build writes **Books-and-Paws-2.10.0-Unsigned.ipa** to the project root. Git excludes generated IPA files. This is an ARM64 iPhone application for iOS 17.4 or later. It needs an Apple signature and provisioning for your device before it can run. A signing and sideloading tool such as [AltStore Classic](https://faq.altstore.io/altstore-classic/your-altstore) can handle this with your own account. Keep the bundle ID and signing account consistent for updates.

The application embeds the complete local UI and 3D renderer in a UIKit scene using WKWebView. It launches from the installed bundle without a server. Online catalog and cover lookups need internet access. The iPhone host writes a versioned JSON library to the app container's Documents directory and uses the iOS share sheet for PNG screenshots and JSON exports. User-selected photos and Files imports use WebKit's system picker.

Safari and the installed app have separate storage. Use ••• → Settings → Export library in the source copy, save the JSON in Files, then import it through Settings on the phone. Export before deleting or reinstalling the app. A restore replaces the destination collection.

## Rebuild

Prefer a device binary linked with Xcode. On a Mac with Xcode and an installed iPhone simulator, after installing dependencies and Pillow, run the following from the repository root.

```sh
node ios/web.mjs
bash ios/simulator.sh
python3 ios/package.py --device-binary ios/build/Device
python3 ios/package.py --verify-only
```

On other platforms use the cross-build path. After installing the main project's dependencies, install Pillow in a Python 3 environment and provide a Zig 0.13.0 executable for Clang. Set LD64_LLD to the path of LLVM ld64.lld or rust-lld. The builder checks segment alignment, space for signing, and chained fixups. The old internal linker produced zero header padding on build 1. Run these commands from the repository root.

```sh
python -m pip install Pillow
python ios/package.py --zig /path/to/zig
python ios/package.py --verify-only
```

The Python builder compiles BookNook.m, links against public iOS framework names using generated text stubs, builds the web assets with Vite, and writes the IPA. PublicAPI.h contains declarations for compilation on hosts without Apple SDK headers. Only system libraries are loaded on the phone. No Apple credentials, provisioning profile or certificate is bundled.

Run the regular Playwright suite after building the IPA and web app. tests/iphone.spec.ts opens the bundled files with a simulated message handler. For a device release, sign the app, test a fresh installation, relaunch in airplane mode, import a photo, save a screenshot and restore a JSON export from Files.

## Journey checks on a signed device

Start with a media backup. Record the Journey total, play for two minutes with the phone locked, pause from the lock screen for one minute, then resume at double speed for one minute. Return to Journey and check for about three new listening minutes. Relaunch and confirm the same total. Repeat after an interruption and with a Bluetooth headset. Leave a PDF open for five minutes without interacting and check that at most three minutes count. Turn a page to resume.

## Listening checks

The host uses [Apple’s playback session](https://developer.apple.com/documentation/avfaudio/avaudiosession) and the audio background mode. The Files picker imports a copy. Use Settings → Back up with media, then Save to Files. Restore the ZIP on another device and check chapter navigation, an EPUB highlight and PDF notes. Keep the source files alongside your backup. Removing or replacing an attachment removes the app copy. The JSON file cannot reconstruct it.

On a signed phone, import a long M4B from Files and several numbered MP3 tracks. Start playback, minimize, hide the player, open another app, lock the phone and check play, pause and skip. Check disconnecting headphones, handling a call and timer expiry. Verify the position on relaunch. Check launching over an older installation with the same identity. Swipe an EPUB page, jump in a PDF, and return after a cold launch.

GitHub’s iPhone launch workflow compiles the native host against the device and simulator SDKs, boots a simulator, checks the library file and process on launch and relaunch, and saves screenshots. A third launch substitutes two generated silent MP3 files at the picker boundary. It presses Listen in the bundled interface and checks advancing playback, seeking, changing tracks, a shortened sleep cutoff, a discarded preview, a qualified listening session, pausing and saved positions after track reordering. The test script and simulated picker are excluded from the device package. This is separate from the Windows package inspection and signed-device testing.
