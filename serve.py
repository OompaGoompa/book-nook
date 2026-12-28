"""Optional local launcher for a built copy of Book Nook. No third-party modules."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

if __name__ == "__main__":
    site = Path(__file__).resolve().parent / "dist"
    if not (site / "index.html").is_file():
        raise SystemExit("Build Book Nook with pnpm build first.")
    handler = partial(SimpleHTTPRequestHandler, directory=str(site))
    with ThreadingHTTPServer(("127.0.0.1", 48216), handler) as server:
        url = "http://127.0.0.1:48216/"
        print("Book Nook is running at", url)
        print("Keep this window open while using the app. Press Ctrl+C to stop.")
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
