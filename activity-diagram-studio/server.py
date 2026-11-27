#!/usr/bin/env python3
"""
Zero-dependency Python 3 static + REST persistence server.
100% API-compatible with `server.js` (`/api/ping`, `/api/diagrams`, `/api/diagrams/<name>`),
allowing users or TAs with Python 3 (and without Node.js) to serve `./public` and `./data`.

Usage:
    python server.py --port 8080
"""

from __future__ import annotations

import argparse
import datetime
import json
import mimetypes
import os
import re
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlparse

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"
DATA_DIR = BASE_DIR / "data"
NAME_RE = re.compile(r"^[\w\-]{1,64}$", re.UNICODE)


class StudioHandler(BaseHTTPRequestHandler):
    data_dir: Path = DATA_DIR

    def log_message(self, fmt: str, *args: Any) -> None:
        print(f"[server.py] {self.address_string()} - {fmt % args}")

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        parts = [p for p in path.split("/") if p]
        if parts and parts[0] == "api":
            self._handle_api_get(parts[1:])
            return
        self._serve_static(path)

    def do_PUT(self) -> None:
        path = urlparse(self.path).path
        parts = [p for p in path.split("/") if p]
        if len(parts) == 3 and parts[0] == "api" and parts[1] == "diagrams":
            name = unquote(parts[2])
            if not NAME_RE.match(name):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "invalid name"})
                return
            length = int(self.headers.get("Content-Length") or 0)
            if length <= 0 or length > 5 * 1024 * 1024:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "invalid body size"})
                return
            try:
                doc = json.loads(self.rfile.read(length).decode("utf-8"))
            except (ValueError, UnicodeDecodeError):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "invalid JSON"})
                return
            if not isinstance(doc, dict) or not all(isinstance(doc.get(k), list) for k in ("lanes", "nodes", "edges")):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "document must contain lanes, nodes, and edges"})
                return
            self.data_dir.mkdir(parents=True, exist_ok=True)
            target = self.data_dir / f"{name}.json"
            tmp = self.data_dir / f"{name}.json.tmp"
            tmp.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
            os.replace(tmp, target)
            self._send_json(HTTPStatus.OK, {"ok": True, "name": name})
            return
        self._send_json(HTTPStatus.NOT_FOUND, {"error": "not found"})

    def do_DELETE(self) -> None:
        path = urlparse(self.path).path
        parts = [p for p in path.split("/") if p]
        if len(parts) == 3 and parts[0] == "api" and parts[1] == "diagrams":
            name = unquote(parts[2])
            if not NAME_RE.match(name):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "invalid name"})
                return
            target = self.data_dir / f"{name}.json"
            if target.exists():
                target.unlink()
            self._send_json(HTTPStatus.OK, {"ok": True})
            return
        self._send_json(HTTPStatus.NOT_FOUND, {"error": "not found"})

    def _handle_api_get(self, parts: list[str]) -> None:
        if parts == ["ping"]:
            self._send_json(HTTPStatus.OK, {"ok": True, "runtime": "python"})
            return
        if parts == ["diagrams"]:
            self.data_dir.mkdir(parents=True, exist_ok=True)
            items = []
            for f in sorted(self.data_dir.glob("*.json")):
                saved_at = ""
                try:
                    saved_at = (json.loads(f.read_text(encoding="utf-8")).get("meta") or {}).get("savedAt") or ""
                except (OSError, ValueError):
                    pass
                stat = f.stat()
                if not saved_at:
                    saved_at = datetime.datetime.fromtimestamp(stat.st_mtime, tz=datetime.timezone.utc).isoformat()
                items.append({"name": f.stem, "savedAt": saved_at, "size": stat.st_size})
            self._send_json(HTTPStatus.OK, items)
            return
        if len(parts) == 2 and parts[0] == "diagrams":
            name = unquote(parts[1])
            if not NAME_RE.match(name):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "invalid name"})
                return
            target = self.data_dir / f"{name}.json"
            if not target.is_file():
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "not found"})
                return
            raw = target.read_bytes()
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(raw)
            return
        self._send_json(HTTPStatus.NOT_FOUND, {"error": "not found"})

    def _serve_static(self, req_path: str) -> None:
        rel = "index.html" if req_path in ("/", "") else unquote(req_path).lstrip("/")
        target = (PUBLIC_DIR / rel).resolve()
        if not str(target).startswith(str(PUBLIC_DIR.resolve())) or not target.is_file():
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return
        mime, _ = mimetypes.guess_type(str(target))
        if target.suffix == ".js":
            mime = "text/javascript; charset=utf-8"
        elif target.suffix == ".css":
            mime = "text/css; charset=utf-8"
        elif target.suffix == ".html":
            mime = "text/html; charset=utf-8"
        elif target.suffix == ".svg":
            mime = "image/svg+xml"
        data = target.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def _send_json(self, status: HTTPStatus, payload: Any) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)


def main() -> None:
    parser = argparse.ArgumentParser(description="Activity Diagram Studio Python Server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--data", default=str(DATA_DIR))
    args = parser.parse_args()
    StudioHandler.data_dir = Path(args.data).resolve()
    StudioHandler.data_dir.mkdir(parents=True, exist_ok=True)
    srv = ThreadingHTTPServer((args.host, args.port), StudioHandler)
    print(f"Activity Diagram Studio (Python) running at http://{args.host}:{args.port}/")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        srv.server_close()


if __name__ == "__main__":
    main()
