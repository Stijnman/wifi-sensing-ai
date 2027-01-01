import errno
from http.client import HTTPConnection
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import unittest
from unittest.mock import patch

import server


class AssetTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        cls.root = Path(temp.name)
        root = patch.object(server, "ROOT", cls.root)
        root.start()
        cls.addClassCleanup(root.stop)
        for name in ["index.html", "app.js", "csi.js", "style.css", ".env"]:
            (cls.root / name).write_bytes(name.encode())
        httpd = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        cls.addClassCleanup(httpd.server_close)
        cls.address = httpd.server_address
        thread = Thread(target=httpd.serve_forever, args=(0.02,), daemon=True)
        thread.start()
        cls.addClassCleanup(thread.join)
        cls.addClassCleanup(httpd.shutdown)

    def request(self, method, path):
        conn = HTTPConnection(*self.address, timeout=3)
        try:
            conn.request(method, path)
            response = conn.getresponse()
            return response.status, response.headers, response.read()
        finally:
            conn.close()

    def test_root_and_query(self):
        for path in ["/", "/index.html", "/?v=1"]:
            status, headers, body = self.request("GET", path)
            self.assertEqual((status, body), (200, b"index.html"))
            self.assertEqual(headers.get_content_type(), "text/html")
            self.assertEqual(headers["X-Content-Type-Options"], "nosniff")
            self.assertEqual(headers["Cache-Control"], "no-store")

    def test_assets(self):
        for name, mime in [("style.css", "text/css"), ("app.js", "text/javascript"),
                           ("csi.js", "text/javascript")]:
            status, headers, body = self.request("GET", "/" + name + "?v=1")
            self.assertEqual((status, body), (200, name.encode()))
            self.assertEqual(headers.get_content_type(), mime)

    def test_head(self):
        status, headers, body = self.request("HEAD", "/")
        self.assertEqual((status, body), (200, b""))
        self.assertEqual(int(headers["Content-Length"]), len(b"index.html"))

    def test_unlisted_paths(self):
        for path in ["/.env", "/server.py", "/../index.html", "/%2e%2e/.env", "/tests/"]:
            self.assertEqual(self.request("GET", path)[0], 404)

    def test_missing_asset(self):
        with patch.object(Path, "read_bytes", side_effect=FileNotFoundError):
            self.assertEqual(self.request("GET", "/app.js")[0], 404)

    def test_no_upload_endpoint(self):
        self.assertEqual(self.request("POST", "/")[0], 501)

    def test_query_is_not_logged(self):
        with patch("sys.stderr", new_callable=StringIO) as log:
            self.request("GET", "/?private")
            self.assertNotIn("private", log.getvalue())


class StartupTests(unittest.TestCase):
    def test_invalid_port(self):
        for value in ["bad", "0", "-1", "65536"]:
            with patch.dict(server.os.environ, PORT=value), patch("sys.stderr", StringIO()):
                self.assertEqual(server.main([]), 2)

    def test_port_in_use(self):
        with patch.dict(server.os.environ, PORT="8181"), patch("sys.stderr", new_callable=StringIO) as log:
            with patch.object(server, "ThreadingHTTPServer", side_effect=OSError(errno.EADDRINUSE, "busy")):
                self.assertEqual(server.main([]), 1)
            self.assertIn("8181 already in use", log.getvalue())

    def test_open_and_shutdown(self):
        with patch.dict(server.os.environ, {}, clear=True), patch.object(server.webbrowser, "open") as launch:
            with patch.object(server, "ThreadingHTTPServer") as constructor:
                instance = constructor.return_value.__enter__.return_value
                instance.serve_forever.side_effect = KeyboardInterrupt
                self.assertEqual(server.main(["--open"]), 0)
                constructor.assert_called_once_with(("127.0.0.1", 8080), server.Handler)
                launch.assert_called_once_with("http://127.0.0.1:8080/")
                constructor.return_value.__exit__.assert_called_once()


if __name__ == "__main__":
    unittest.main()
