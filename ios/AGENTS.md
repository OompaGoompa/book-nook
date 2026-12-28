# iPhone release checks

Prefer the Apple SDK and linker for iOS releases. For local cross-builds use the LLVM linker in package.py. Do not reuse the original Zig build-exe link step. The old Book Nook and Hexward first builds left zero bytes for signing metadata.

Keep the bundle ID stable, increment the build number, and run package.py --verify-only against the delivered archive. Record separately whether the native app launched on the iOS simulator and on a signed device. Browser-only checks and archive checks do not establish a native launch. When a launch fails, check the matching iPhone crash report before attributing the failure to a particular cause.
