"""Build a self-contained iPhone IPA for signing. Requires Python, Pillow, Zig and pnpm install."""
import argparse
import io
import os
import plistlib
from pathlib import Path
import shutil
import stat
import struct
import subprocess
import zipfile
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
OUT = Path("ios/build")
APP = "BookNook"
PREFIX = f"Payload/{APP}.app/"
IPA = Path("Books-and-Paws-2.10.0-Unsigned.ipa")
MINIMUM = "17.4"

def commands(binary):
    assert struct.unpack_from("<II", binary) == (0xfeedfacf, 0x100000c)
    off = 32
    for _ in range(struct.unpack_from("<I", binary, 16)[0]):
        kind, size = struct.unpack_from("<II", binary, off)
        yield kind, binary[off:off+size]
        off += size

def imports(binary):
    for kind, data in commands(binary):
        if kind != 2:
            continue
        symbols, total, strings = struct.unpack_from("<III", data, 8)
        for j in range(total):
            idx, flags = struct.unpack_from("<IB", binary, symbols+16*j)
            if flags == 1:
                yield binary[strings+idx:].split(b"\0",1)[0].decode("ascii")

def framework(name):
    if name == "objc":
        return "/usr/lib/libobjc.A.dylib"
    if name == "System":
        return "/usr/lib/libSystem.B.dylib"
    return f"/System/Library/Frameworks/{name}.framework/{name}"

def link_flags(obj):
    # Text stubs are linker inputs only. All implementations come from iOS.
    libraries = {"System": ["dyld_stub_binder"], "objc": [], "Foundation": [],
                 "CoreFoundation": [], "UIKit": [], "WebKit": [], "AVFoundation": [], "CoreMedia": [], "AVFAudio": [], "MediaPlayer": [], "PDFKit": [], "UniformTypeIdentifiers": []}
    for sym in imports(obj):
        if sym == "___CFConstantStringClassReference":
            lib = "CoreFoundation"
        elif sym.startswith(("_OBJC_EHTYPE_id", "_objc_", "__objc_", "___objc_")) or sym.endswith("_$_NSObject"):
            lib = "objc"
        elif sym in ("_UIApplicationMain","_UIAccessibilityIsReduceMotionEnabled") or "_$_UI" in sym:
            lib = "UIKit"
        elif "_$_WK" in sym:
            lib = "WebKit"
        elif "_$_AVPlayer" in sym or sym.startswith("_AVPlayerItem"):
            lib = "AVFoundation"
        elif sym.startswith("_CMTime"):
            lib = "CoreMedia"
        elif "_$_AV" in sym or sym.startswith("_AV"):
            lib = "AVFAudio"
        elif "_$_MP" in sym or sym.startswith("_MP"):
            lib = "MediaPlayer"
        elif "_$_PDF" in sym or sym.startswith("_PDF"):
            lib = "PDFKit"
        elif sym == "_UTTypeData":
            lib = "UniformTypeIdentifiers"
        elif sym == "_NSFileSize" or "_$_NS" in sym or sym in ("_NSHomeDirectory", "_NSTemporaryDirectory"):
            lib = "Foundation"
        elif sym.startswith(("__Unwind_", "___stack_chk", "__NSConcrete", "__Block_", "_mem", "_bzero")):
            lib = "System"
        else:
            raise ValueError(f"Unknown system symbol {sym}")
        libraries[lib].append(sym)
    flags = []
    for lib, symbols in libraries.items():
        if lib in ("System", "objc"):
            path = OUT / f"lib{lib}.tbd"
            flags += ["-l"+lib]
        else:
            path = OUT / f"{lib}.framework" / f"{lib}.tbd"
            flags += ["-framework", lib]
        path.parent.mkdir(exist_ok=True)
        names = ", ".join(repr(sym) for sym in symbols)
        path.write_text(f"""--- !tapi-tbd
tbd-version: 4
targets: [ arm64-ios ]
install-name: '{framework(lib)}'
exports:
  - targets: [ arm64-ios ]
    symbols: [ {names} ]
...
""", encoding="ascii")
    return flags

def compile_host(zig):
    obj = OUT / "BookNook.o"
    env = {**os.environ, "ZIG_GLOBAL_CACHE_DIR": str(OUT.resolve() / "zig-cache")}
    def invoke(*args):
        subprocess.run([zig, *args], env=env, check=True)
    invoke("clang", "-target", "arm64-apple-ios"+MINIMUM, "-Os", "-fobjc-arc",
           "-fblocks", "-Wall", "-Werror", "-c", "ios/BookNook.m", "-o", obj)
    flags = link_flags(obj.read_bytes())
    # Use LLVM's Mach-O linker. Never fall back to the Zig 0.13 internal linker.
    local = OUT / "local-llvm" / "rust-lld.exe"
    linker = os.environ.get("LD64_LLD") or (str(local) if local.exists() else shutil.which("ld64.lld"))
    if not linker:
        raise SystemExit("Set LD64_LLD to LLVM ld64.lld or rust-lld.")
    driver = [linker]
    if Path(linker).stem == "rust-lld":
        driver += ["-flavor", "darwin"]
    subprocess.run([*driver, "-arch", "arm64", "-platform_version", "ios", MINIMUM, MINIMUM,
                    "-headerpad", "1000", "-fixup_chains", "-no_adhoc_codesign",
                    "-o", OUT/APP, obj, "-L"+str(OUT), "-F"+str(OUT), *flags],check=True)
    check_layout((OUT/APP).read_bytes())

def check_layout(binary):
    cmds = list(commands(binary))
    end = 32 + struct.unpack_from("<I",binary,20)[0]
    segments = {cmd[8:24].rstrip(b"\0"):cmd for kind,cmd in cmds if kind==25}
    first = struct.unpack_from("<I",segments[b"__TEXT"],72+48)[0]
    if first-end < 16 or any(binary[end:first]):
        raise ValueError(f"Insufficient space for signing: {first-end} bytes")
    for name,cmd in segments.items():
        address,size,offset,filesize = struct.unpack_from("<4Q",cmd,24)
        # The final link-edit region can end at EOF within its last page.
        if address%16384 or offset%16384 or size < filesize or (name!=b"__LINKEDIT" and (filesize%16384 or size%16384)):
            raise ValueError(f"Misaligned iOS segment {name!r}")
        if name==b"__LINKEDIT" and offset+filesize!=len(binary):
            raise ValueError("Trailing data after link edit")
        if offset+filesize>len(binary):
            raise ValueError("Truncated segment")
    if not any(kind==0x80000034 for kind,_ in cmds):
        raise ValueError("Missing chained fixups")
    print("Layout OK. Header reserve:",first-end,"bytes. 16 KiB segments, chained fixups.")

def package():
    files = {APP:(OUT/APP).read_bytes(),"PkgInfo":b"APPL????","LICENSE":Path("LICENSE").read_bytes()}
    files["Reader-Licenses.txt"] = Path("public/reader-licenses.txt").read_bytes()
    web = OUT/"Library"
    for name in ("index.html","style.css","safe.css","mark.svg","app.js"):
        files["Library/"+name] = (web/name).read_bytes()
    bases = []
    icon = Image.open("public/icon1024.png").convert("RGB")
    for points in (60,40,29,20):
        bases.append(f"AppIcon{points}x{points}")
        for scale in (2,3):
            buf = io.BytesIO()
            icon.resize((points*scale,)*2,Image.Resampling.LANCZOS).save(buf,format="PNG")
            files[f"{bases[-1]}@{scale}x.png"] = buf.getvalue()
    scene = dict(UISceneConfigurationName=APP, UISceneClassName="UIWindowScene",
                 UISceneDelegateClassName="NookScene")
    info = dict(CFBundleName=APP, CFBundleDisplayName="Books & Paws", CFBundleExecutable=APP,
        CFBundleIdentifier="com.oompagoompa.booknook", CFBundlePackageType="APPL",
        CFBundleShortVersionString="2.10.0", CFBundleVersion="25", CFBundleDevelopmentRegion="en",
        CFBundleSupportedPlatforms=["iPhoneOS"], CFBundleInfoDictionaryVersion="6.0",
        UIBackgroundModes=["audio"], UIDeviceFamily=[1], MinimumOSVersion=MINIMUM, LSRequiresIPhoneOS=True,
        UIRequiredDeviceCapabilities=["arm64"], UILaunchScreen={},
        UISupportedInterfaceOrientations=["UIInterfaceOrientationPortrait"],
        CFBundleIconFiles=bases, CFBundleIcons={"CFBundlePrimaryIcon":{"CFBundleIconFiles":bases}},
        NSCameraUsageDescription="Take a photo to use as a book cover.",
        NSPhotoLibraryUsageDescription="Choose a book cover from your photos.",
        NSPhotoLibraryAddUsageDescription="Save your reading room screenshot to Photos.",
        UIApplicationSceneManifest=dict(UIApplicationSupportsMultipleScenes=False,
          UISceneConfigurations={"UIWindowSceneSessionRoleApplication":[scene]}))
    files["Info.plist"] = plistlib.dumps(info,fmt=plistlib.FMT_BINARY)
    with zipfile.ZipFile(IPA,"w") as z:
        for name,data in sorted(files.items()):
            entry = zipfile.ZipInfo(PREFIX+name)
            entry.create_system = 3
            entry.external_attr = (stat.S_IFREG | (0o755 if name==APP else 0o644)) << 16
            z.writestr(entry,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)

def verify():
    with zipfile.ZipFile(IPA) as z:
        assert z.testzip() is None
        info = plistlib.loads(z.read(PREFIX+"Info.plist"))
        executable = PREFIX+info["CFBundleExecutable"]
        assert z.getinfo(executable).external_attr >> 16 & 0o111
        binary = z.read(executable)
        check_layout(binary)
        assert struct.unpack_from("<I",binary,12)[0] == 2
        cmds = list(commands(binary))
        platform = next(struct.unpack_from("<II",b,8) for k,b in cmds if k == 50)
        assert platform == (2, (17 << 16) + (4 << 8)), platform
        assert any(k==0x80000028 for k,b in cmds)
        linked = [b[24:].split(b"\0",1)[0].decode() for k,b in cmds if k==12]
        assert info["UIBackgroundModes"] == ["audio"]
        for name in ("UIKit","WebKit","Foundation","objc","System","AVFoundation","CoreMedia","AVFAudio","MediaPlayer","PDFKit","UniformTypeIdentifiers"):
            assert framework(name) in linked
        assert b"NookScene" in binary and b"NookApp" in binary
        for file in ("index.html","style.css","safe.css","app.js","mark.svg"):
            assert z.read(PREFIX+"Library/"+file)==(OUT/"Library"/file).read_bytes()
        assert b"bookNook" in z.read(PREFIX+"Library/app.js")
        assert b"audioCheck" not in binary and b"audioCheck" not in z.read(PREFIX+"Library/app.js")
        print("Verified arm64 iPhoneOS",MINIMUM,"executable, load commands, frameworks, icons and resources.")
        print(IPA.resolve(), IPA.stat().st_size,"bytes",len(z.namelist()),"entries. Requires signing.")

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--zig",default=os.environ.get("ZIG") or shutil.which("zig"))
    parser.add_argument("--verify-only",action="store_true")
    parser.add_argument("--device-binary", type=Path, help="Unsigned Apple SDK build from simulator.sh")
    opts=parser.parse_args()
    if not opts.verify_only:
        if not opts.zig and not opts.device_binary:
            parser.error("Pass --zig PATH to Zig 0.13.0")
        OUT.mkdir(exist_ok=True)
        if opts.device_binary:
            binary=opts.device_binary.read_bytes()
            check_layout(binary)
            (OUT/APP).write_bytes(binary)
        else:
            compile_host(opts.zig)
        subprocess.run(["node","ios/web.mjs"],check=True)
        package()
    verify()
