#!/usr/bin/env python3
"""Serve the Wi-Fi sensing dashboard with only the Python standard library."""

import argparse
import errno
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import sys
import webbrowser

ROOT = Path(__file__).resolve().parent
ASSETS = {
    "/index.html": "text/html",
    "/style.css": "text/css",
    "/app.js": "text/javascript",
    "/csi.js": "text/javascript",
}


class Handler(BaseHTTPRequestHandler):
    def log_request(self, code="-", size="-"):
        # Do not log request URLs or query strings.
        self.log_message("%s %s", self.command, code)

    def do_GET(self):
        self.serve_asset(send_body=True)

    def do_HEAD(self):
        self.serve_asset(send_body=False)

    def serve_asset(self, send_body):
        route = self.path.partition("?")[0]
        if route == "/":
            route = "/index.html"
        if route not in ASSETS:
            self.send_error(404)
            return
        try:
            content = (ROOT / route[1:]).read_bytes()
        except OSError:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", ASSETS[route] + "; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        if send_body:
            self.wfile.write(content)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--open", action="store_true", help="Open the dashboard in your browser")
    args = parser.parse_args(argv)
    try:
        port = int(os.environ.get("PORT", "8080"))
        if not 1 <= port <= 65535:
            raise ValueError
    except ValueError:
        print("PORT must be an integer from 1 to 65535.", file=sys.stderr)
        return 2

    host = os.environ.get("HOST", "127.0.0.1")
    try:
        with ThreadingHTTPServer((host, port), Handler) as httpd:
            url = f"http://127.0.0.1:{port}/"
            print(f"Serving at {url} (Ctrl+C to stop)", flush=True)
            if args.open:
                webbrowser.open(url)
            httpd.serve_forever()
    except OSError as exc:
        if exc.errno == errno.EADDRINUSE:
            print(f"Port {port} already in use. Set PORT to another port.", file=sys.stderr)
        else:
            print(f"Server error: {exc}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("\nStopped.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
